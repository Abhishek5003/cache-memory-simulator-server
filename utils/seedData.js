require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Simulation = require('../models/Simulation');
const { runFifoSimulation } = require('./fifo');
const { runLruSimulation } = require('./lru');

const SAMPLE_WORKLOADS = [
  {
    label: 'Classic Textbook Reference String',
    cacheSize: 3,
    pages: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1],
  },
  {
    label: "Belady's Anomaly Demonstration (Size 3)",
    cacheSize: 3,
    pages: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
  },
  {
    label: 'High Temporal Locality Workload',
    cacheSize: 4,
    pages: [1, 2, 1, 3, 1, 2, 4, 1, 2, 5, 2, 1, 3, 4, 1, 2],
  },
];

async function seedDatabase() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Cannot seed database: MongoDB is not reachable.');
    process.exit(1);
  }

  try {
    await Simulation.deleteMany({});
    const docs = [];

    for (const item of SAMPLE_WORKLOADS) {
      const fifo = runFifoSimulation(item.cacheSize, item.pages);
      docs.push({
        algorithm: 'FIFO',
        cacheSize: item.cacheSize,
        referenceString: item.pages.join(' '),
        pages: item.pages,
        steps: fifo.steps,
        statistics: fifo.statistics,
        label: `${item.label} (FIFO)`,
      });

      const lru = runLruSimulation(item.cacheSize, item.pages);
      docs.push({
        algorithm: 'LRU',
        cacheSize: item.cacheSize,
        referenceString: item.pages.join(' '),
        pages: item.pages,
        steps: lru.steps,
        statistics: lru.statistics,
        label: `${item.label} (LRU)`,
      });
    }

    await Simulation.insertMany(docs);
    console.log(`Successfully seeded ${docs.length} sample simulations.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  } finally {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { SAMPLE_WORKLOADS };
