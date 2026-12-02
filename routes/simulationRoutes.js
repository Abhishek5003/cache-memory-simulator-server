const express = require('express');
const {
  simulateFifo,
  simulateLru,
  compareAlgorithms,
  saveSimulation,
  getHistory,
  getAdminStats,
  getSimulationById,
  deleteSimulation,
} = require('../controllers/simulationController');

const router = express.Router();

// Simulation execution endpoints
router.post('/simulate/fifo', simulateFifo);
router.post('/simulate/lru', simulateLru);
router.post('/simulate/compare', compareAlgorithms);

// Persistence & Admin endpoints (specific routes before :id)
router.post('/simulation/save', saveSimulation);
router.get('/simulation/history', getHistory);
router.get('/simulation/stats', getAdminStats);
router.get('/simulation/:id', getSimulationById);
router.delete('/simulation/:id', deleteSimulation);

module.exports = router;
