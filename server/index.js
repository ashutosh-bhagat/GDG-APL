require('dotenv').config()
const express = require('express')
const cors = require('cors')
const axios = require('axios')
const NodeCache = require('node-cache')

const app = express()
const cache = new NodeCache({ stdTTL: 60 })

const CRICAPI_KEY = process.env.CRICAPI_KEY || ''
const CRICAPI_BASE = 'https://api.cricapi.com/v1'
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176'],
}))
app.use(express.json())

// ─── Mock fallback data ──────────────────────────────────────────────────────
const mockLive = {
  source: 'mock',
  liveMatch: {
    id: 'mock-mi-rcb-52',
    name: 'Mumbai Indians vs Royal Challengers Bengaluru, Match 52',
    matchType: 'T20',
    status: 'Royal Challengers Bengaluru innings',
    venue: 'Wankhede Stadium, Mumbai',
    date: '2026-05-16',
    teams: ['Mumbai Indians', 'Royal Challengers Bengaluru'],
    score: [
      { r: 178, w: 6, o: 20.0, inning: 'Mumbai Indians Inning 1' },
      { r: 134, w: 4, o: 16.0, inning: 'Royal Challengers Bengaluru Inning 1' },
    ],
    matchStarted: true,
    matchEnded: false,
    tossWinner: 'Mumbai Indians',
    tossChoice: 'bat',
  },
}

const mockStandings = {
  source: 'mock',
  standings: [
    { rank: 1, team: 'Royal Challengers Bengaluru', shortName: 'RCB', played: 14, won: 9, lost: 5, points: 18, nrr: '+0.823' },
    { rank: 2, team: 'Mumbai Indians', shortName: 'MI', played: 14, won: 9, lost: 5, points: 18, nrr: '+0.642' },
    { rank: 3, team: 'Kolkata Knight Riders', shortName: 'KKR', played: 14, won: 8, lost: 6, points: 16, nrr: '+0.541' },
    { rank: 4, team: 'Sunrisers Hyderabad', shortName: 'SRH', played: 14, won: 8, lost: 6, points: 16, nrr: '+0.312' },
    { rank: 5, team: 'Gujarat Titans', shortName: 'GT', played: 14, won: 7, lost: 7, points: 14, nrr: '+0.124' },
    { rank: 6, team: 'Chennai Super Kings', shortName: 'CSK', played: 14, won: 7, lost: 7, points: 14, nrr: '-0.089' },
    { rank: 7, team: 'Rajasthan Royals', shortName: 'RR', played: 14, won: 6, lost: 8, points: 12, nrr: '-0.234' },
    { rank: 8, team: 'Lucknow Super Giants', shortName: 'LSG', played: 14, won: 6, lost: 8, points: 12, nrr: '-0.456' },
    { rank: 9, team: 'Delhi Capitals', shortName: 'DC', played: 14, won: 4, lost: 10, points: 8, nrr: '-0.789' },
    { rank: 10, team: 'Punjab Kings', shortName: 'PBKS', played: 14, won: 3, lost: 11, points: 6, nrr: '-0.912' },
  ],
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
async function fetchCricAPI(endpoint, params = {}) {
  if (!CRICAPI_KEY) return null
  try {
    const res = await axios.get(`${CRICAPI_BASE}/${endpoint}`, {
      params: { apikey: CRICAPI_KEY, ...params },
      timeout: 8000,
    })
    return res.data
  } catch (err) {
    console.error(`CricAPI error [${endpoint}]:`, err.message)
    return null
  }
}

function filterIPL(matches) {
  if (!matches) return []
  return matches.filter(m =>
    m.name && (
      m.name.toLowerCase().includes('ipl') ||
      m.name.toLowerCase().includes('indian premier league') ||
      ['Mumbai Indians', 'Chennai Super Kings', 'Royal Challengers', 'Kolkata Knight Riders',
       'Sunrisers Hyderabad', 'Delhi Capitals', 'Punjab Kings', 'Rajasthan Royals',
       'Gujarat Titans', 'Lucknow Super Giants'].some(t => m.name.includes(t))
    )
  )
}

// ─── Routes ──────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', hasApiKey: !!CRICAPI_KEY, timestamp: new Date().toISOString() })
})

// Live matches (60-second cache)
app.get('/api/live', async (req, res) => {
  const key = 'live_matches'
  const cached = cache.get(key)
  if (cached) return res.json({ ...cached, cached: true })

  const data = await fetchCricAPI('currentMatches', { offset: 0 })

  if (!data || !data.data) {
    return res.json(mockLive)
  }

  const iplMatches = filterIPL(data.data)
  const result = {
    source: 'live',
    matches: iplMatches,
    liveMatch: iplMatches.find(m => m.matchStarted && !m.matchEnded) || iplMatches[0] || null,
    totalMatches: iplMatches.length,
    fetchedAt: new Date().toISOString(),
  }
  cache.set(key, result)
  res.json(result)
})

// Detailed scorecard for a match
app.get('/api/match/:id', async (req, res) => {
  const { id } = req.params
  const key = `match_${id}`
  const cached = cache.get(key)
  if (cached) return res.json({ ...cached, cached: true })

  const data = await fetchCricAPI('match_scorecard', { id })

  if (!data || !data.data) {
    return res.status(404).json({ error: 'Match not found', source: 'mock' })
  }

  cache.set(key, data.data, 60)
  res.json({ source: 'live', data: data.data })
})

// Series info — IPL 2026 standings
app.get('/api/series/:id', async (req, res) => {
  const { id } = req.params
  const key = `series_${id}`
  const cached = cache.get(key)
  if (cached) return res.json({ ...cached, cached: true })

  const data = await fetchCricAPI('series_info', { id })
  if (!data || !data.data) return res.json(mockStandings)

  cache.set(key, data.data, 300)
  res.json({ source: 'live', data: data.data })
})

// Player search
app.get('/api/players', async (req, res) => {
  const { search = '' } = req.query
  const key = `players_${search}`
  const cached = cache.get(key)
  if (cached) return res.json({ ...cached, cached: true })

  const data = await fetchCricAPI('players', { search, offset: 0 })
  if (!data || !data.data) return res.json({ source: 'mock', players: [] })

  cache.set(key, data.data, 300)
  res.json({ source: 'live', players: data.data })
})

// Mock standings (always available)
app.get('/api/standings', (req, res) => res.json(mockStandings))

// ─── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\nIPL Pulse API server running on http://localhost:${PORT}`)
  console.log(`CricAPI key: ${CRICAPI_KEY ? '✓ configured' : '✗ not set — using mock data'}`)
  console.log(`To get a free API key: https://cricapi.com\n`)
})
