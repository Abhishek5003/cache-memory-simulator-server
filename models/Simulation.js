const mongoose = require('mongoose');

const StepSchema = new mongoose.Schema(
  {
    step: { type: Number, required: true },
    requestedPage: { type: Number, required: true },
    cacheState: { type: [Number], required: true },
    status: { type: String, enum: ['HIT', 'FAULT'], required: true },
    victimPage: { type: Number, default: null },
    replacedIndex: { type: Number, default: null },
    explanation: { type: String, required: true },
  },
  { _id: false }
);

const StatisticsSchema = new mongoose.Schema(
  {
    totalRequests: { type: Number, required: true },
    hits: { type: Number, required: true },
    faults: { type: Number, required: true },
    hitRatio: { type: Number, required: true },
    missRatio: { type: Number, required: true },
    executionTimeMs: { type: Number, required: true },
    efficiencyScore: { type: Number, required: true },
  },
  { _id: false }
);

const SimulationSchema = new mongoose.Schema(
  {
    algorithm: {
      type: String,
      enum: ['FIFO', 'LRU'],
      required: [true, 'Algorithm is required'],
      uppercase: true,
    },
    cacheSize: {
      type: Number,
      required: [true, 'Cache size is required'],
      min: [1, 'Cache size must be at least 1'],
      max: [50, 'Cache size cannot exceed 50'],
    },
    referenceString: {
      type: String,
      required: [true, 'Reference string is required'],
      trim: true,
    },
    pages: {
      type: [Number],
      required: true,
    },
    steps: {
      type: [StepSchema],
      required: true,
    },
    statistics: {
      type: StatisticsSchema,
      required: true,
    },
    label: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

SimulationSchema.index({ algorithm: 1, createdAt: -1 });
SimulationSchema.index({ referenceString: 'text', label: 'text' });

module.exports = mongoose.model('Simulation', SimulationSchema);
