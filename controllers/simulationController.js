const Simulation = require('../models/Simulation');
const { isDbConnected } = require('../config/db');
const { validateSimulationInput } = require('../utils/validator');
const { runFifoSimulation } = require('../utils/fifo');
const { runLruSimulation } = require('../utils/lru');

/**
 * POST /simulate/fifo
 * Runs FIFO cache replacement simulation without persisting.
 */
const simulateFifo = (req, res, next) => {
  try {
    const validation = validateSimulationInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const result = runFifoSimulation(validation.cacheSize, validation.pages);
    return res.status(200).json({
      success: true,
      data: {
        ...result,
        referenceString: validation.normalizedReferenceString,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /simulate/lru
 * Runs LRU cache replacement simulation without persisting.
 */
const simulateLru = (req, res, next) => {
  try {
    const validation = validateSimulationInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const result = runLruSimulation(validation.cacheSize, validation.pages);
    return res.status(200).json({
      success: true,
      data: {
        ...result,
        referenceString: validation.normalizedReferenceString,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /simulate/compare
 * Runs both FIFO and LRU on identical inputs and provides comparison insights.
 */
const compareAlgorithms = (req, res, next) => {
  try {
    const validation = validateSimulationInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const fifoResult = runFifoSimulation(validation.cacheSize, validation.pages);
    const lruResult = runLruSimulation(validation.cacheSize, validation.pages);

    const fifoHits = fifoResult.statistics.hits;
    const lruHits = lruResult.statistics.hits;

    let winner = 'TIE';
    let recommendation =
      'Both FIFO and LRU achieved identical hit/fault performance on this reference string. FIFO is simpler to implement in hardware due to lower overhead.';

    if (lruHits > fifoHits) {
      winner = 'LRU';
      const diff = lruHits - fifoHits;
      recommendation = `LRU outperformed FIFO by ${diff} cache hit${diff > 1 ? 's' : ''} (${lruResult.statistics.hitRatio}% vs ${fifoResult.statistics.hitRatio}%). This workload exhibits temporal locality, making LRU the recommended policy.`;
    } else if (fifoHits > lruHits) {
      winner = 'FIFO';
      const diff = fifoHits - lruHits;
      recommendation = `FIFO outperformed LRU by ${diff} cache hit${diff > 1 ? 's' : ''} (${fifoResult.statistics.hitRatio}% vs ${lruResult.statistics.hitRatio}%). For this access pattern, FIFO avoids extra recency tracking overhead while delivering higher hits.`;
    }

    return res.status(200).json({
      success: true,
      data: {
        cacheSize: validation.cacheSize,
        referenceString: validation.normalizedReferenceString,
        pages: validation.pages,
        fifo: fifoResult,
        lru: lruResult,
        comparison: {
          winner,
          recommendation,
          hitDifference: Math.abs(lruHits - fifoHits),
          faultDifference: Math.abs(lruResult.statistics.faults - fifoResult.statistics.faults),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /simulation/save
 * Validates and saves a simulation run to MongoDB.
 */
const saveSimulation = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please ensure MongoDB is running.',
      });
    }

    const { algorithm, label } = req.body;
    const algo = String(algorithm || '').toUpperCase();
    if (!['FIFO', 'LRU'].includes(algo)) {
      return res.status(400).json({
        success: false,
        message: 'Algorithm must be either FIFO or LRU.',
      });
    }

    const validation = validateSimulationInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const computed =
      algo === 'FIFO'
        ? runFifoSimulation(validation.cacheSize, validation.pages)
        : runLruSimulation(validation.cacheSize, validation.pages);

    const saved = await Simulation.create({
      algorithm: algo,
      cacheSize: computed.cacheSize,
      referenceString: validation.normalizedReferenceString,
      pages: computed.pages,
      steps: computed.steps,
      statistics: computed.statistics,
      label: typeof label === 'string' ? label.trim().slice(0, 120) : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Simulation saved to history.',
      data: saved,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /simulation/history
 * Returns saved simulations with optional search & algorithm filter.
 */
const getHistory = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please ensure MongoDB is running.',
      });
    }

    const { search = '', algorithm = '', limit = 50, page = 1 } = req.query;
    const query = {};

    if (algorithm && ['FIFO', 'LRU'].includes(algorithm.toUpperCase())) {
      query.algorithm = algorithm.toUpperCase();
    }

    if (search && search.trim().length > 0) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { referenceString: regex },
        { label: regex },
        { algorithm: regex },
      ];
    }

    const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const parsedPage = Math.max(1, Number(page) || 1);
    const skip = (parsedPage - 1) * parsedLimit;

    const [simulations, total] = await Promise.all([
      Simulation.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Simulation.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      count: simulations.length,
      total,
      page: parsedPage,
      data: simulations,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /simulation/stats
 * Returns aggregated metrics for the Admin Dashboard.
 */
const getAdminStats = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please ensure MongoDB is running.',
      });
    }

    const [totalSimulations, algoAgg, avgAgg, recentSimulations] = await Promise.all([
      Simulation.countDocuments(),
      Simulation.aggregate([
        { $group: { _id: '$algorithm', count: { $sum: 1 }, avgHitRatio: { $avg: '$statistics.hitRatio' } } },
        { $sort: { count: -1 } },
      ]),
      Simulation.aggregate([
        {
          $group: {
            _id: null,
            averageHitRatio: { $avg: '$statistics.hitRatio' },
            averageMissRatio: { $avg: '$statistics.missRatio' },
            averageExecutionTime: { $avg: '$statistics.executionTimeMs' },
          },
        },
      ]),
      Simulation.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .select('algorithm cacheSize referenceString statistics label createdAt')
        .lean(),
    ]);

    const mostUsedAlgorithm = algoAgg.length > 0 ? algoAgg[0]._id : 'N/A';
    const averageHitRatio =
      avgAgg.length > 0 ? Number(avgAgg[0].averageHitRatio.toFixed(2)) : 0;
    const averageMissRatio =
      avgAgg.length > 0 ? Number(avgAgg[0].averageMissRatio.toFixed(2)) : 0;
    const averageExecutionTime =
      avgAgg.length > 0 ? Number(avgAgg[0].averageExecutionTime.toFixed(4)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalSimulations,
        mostUsedAlgorithm,
        averageHitRatio,
        averageMissRatio,
        averageExecutionTime,
        algorithmBreakdown: algoAgg.map((item) => ({
          algorithm: item._id,
          count: item.count,
          avgHitRatio: Number((item.avgHitRatio || 0).toFixed(2)),
        })),
        recentSimulations,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /simulation/:id
 * Retrieves a single simulation record by ID.
 */
const getSimulationById = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please ensure MongoDB is running.',
      });
    }

    const simulation = await Simulation.findById(req.params.id).lean();
    if (!simulation) {
      return res.status(404).json({
        success: false,
        message: 'Simulation not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: simulation,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /simulation/:id
 * Deletes a simulation record by ID.
 */
const deleteSimulation = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable. Please ensure MongoDB is running.',
      });
    }

    const deleted = await Simulation.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Simulation not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Simulation deleted successfully.',
      data: { id: req.params.id },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  simulateFifo,
  simulateLru,
  compareAlgorithms,
  saveSimulation,
  getHistory,
  getAdminStats,
  getSimulationById,
  deleteSimulation,
};
