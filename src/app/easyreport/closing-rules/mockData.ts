// src/app/easyreport/closing/mockData.ts
import { ClosingRuleModel } from './types';

export const mockClosingRuleModels: ClosingRuleModel[] = [
  {
    id: '1',
    code: 'CL_ADJ_001',
    description: 'FX Revaluation Adjustments',
    type: 'AUTOMATIC_ADJUSTMENTS',
    lastModified: '2025-11-20T10:30:00Z',
  },
  {
    id: '2',
    code: 'CL_ALLOC_001',
    description: 'Corporate Overhead Allocation',
    type: 'ALLOCATION_RULES',
    lastModified: '2025-11-21T14:15:00Z',
  },
];
