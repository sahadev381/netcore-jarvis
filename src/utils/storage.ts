import {
  INITIAL_APPROVALS,
  INITIAL_AUTOMATION_RULES,
  INITIAL_BILLING_RECORDS,
  INITIAL_CHIEFS,
  INITIAL_CMS_ITEMS,
  INITIAL_CONNECTORS,
  INITIAL_ERP_ITEMS,
  createInitialSubAgents,
} from '../data/businessOsData';
import {
  INITIAL_HEYBRAIN_AUDIT,
  INITIAL_HEYBRAIN_ITEMS,
} from '../data/heyBrainData';
import { INITIAL_ACTIVITY } from '../data/ispData';
import {
  INITIAL_PAYMENT_TXNS,
  INITIAL_RENEWAL_RULES,
  INITIAL_SCHEDULED_ROUTINES,
} from '../data/opsData';
import { INITIAL_INFRA_CONNECTORS } from '../data/settingsData';
import type { BusinessOsState } from '../types';

const STORAGE_KEY = 'netcore_jarvis_business_os_v1';
export const OS_SCHEMA_VERSION = 1;

export function createDefaultBusinessOs(): BusinessOsState {
  return {
    version: OS_SCHEMA_VERSION,
    chiefs: INITIAL_CHIEFS,
    subAgents: createInitialSubAgents(),
    connectors: INITIAL_CONNECTORS,
    cmsItems: INITIAL_CMS_ITEMS,
    erpItems: INITIAL_ERP_ITEMS,
    billingRecords: INITIAL_BILLING_RECORDS,
    automationRules: INITIAL_AUTOMATION_RULES,
    approvals: INITIAL_APPROVALS,
    activity: INITIAL_ACTIVITY,
    heyBrainItems: INITIAL_HEYBRAIN_ITEMS,
    heyBrainAudit: INITIAL_HEYBRAIN_AUDIT,
    heyBrainEndpoint: '',
    infraConnectors: INITIAL_INFRA_CONNECTORS,
    paymentTxns: INITIAL_PAYMENT_TXNS,
    renewalRules: INITIAL_RENEWAL_RULES,
    scheduledRoutines: INITIAL_SCHEDULED_ROUTINES,
  };
}

export function loadBusinessOsState(): BusinessOsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultBusinessOs();
    const parsed = JSON.parse(raw) as Partial<BusinessOsState>;
    if (
      !parsed ||
      parsed.version !== OS_SCHEMA_VERSION ||
      !Array.isArray(parsed.subAgents) ||
      parsed.subAgents.length !== 99
    ) {
      return createDefaultBusinessOs();
    }
    const defaults = createDefaultBusinessOs();
    return {
      ...defaults,
      ...parsed,
      heyBrainItems: Array.isArray(parsed.heyBrainItems)
        ? parsed.heyBrainItems
        : defaults.heyBrainItems,
      heyBrainAudit: Array.isArray(parsed.heyBrainAudit)
        ? parsed.heyBrainAudit
        : defaults.heyBrainAudit,
      heyBrainEndpoint:
        typeof parsed.heyBrainEndpoint === 'string'
          ? parsed.heyBrainEndpoint
          : '',
      infraConnectors: Array.isArray(parsed.infraConnectors)
        ? parsed.infraConnectors
        : defaults.infraConnectors,
      paymentTxns: Array.isArray(parsed.paymentTxns)
        ? parsed.paymentTxns
        : defaults.paymentTxns,
      renewalRules: Array.isArray(parsed.renewalRules)
        ? parsed.renewalRules
        : defaults.renewalRules,
      scheduledRoutines: Array.isArray(parsed.scheduledRoutines)
        ? parsed.scheduledRoutines
        : defaults.scheduledRoutines,
    };
  } catch {
    return createDefaultBusinessOs();
  }
}

export function saveBusinessOsState(state: BusinessOsState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota failures gracefully
  }
}

export function resetBusinessOsStorage(): BusinessOsState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultBusinessOs();
}
