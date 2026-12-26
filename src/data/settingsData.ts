import type {
  ConnectorAccessLevel,
  ConnectorDeviceType,
  DepartmentId,
  InfrastructureConnector,
} from '../types';

export interface ConnectorTypeMeta {
  id: ConnectorDeviceType;
  label: string;
  vendorPresets: string[];
  defaultPath: string;
  defaultMethod: 'GET' | 'POST' | 'PUT';
  defaultPayload: string;
  hint: string;
}

export const CONNECTOR_TYPE_LIST: ConnectorTypeMeta[] = [
  {
    id: 'olt',
    label: 'OLT',
    vendorPresets: ['Huawei MA5800', 'ZTE C320/C600', 'VSOL GPON/EPON', 'BDCOM'],
    defaultPath: '/api/v1/ont/status',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "oltSlot": "0/1",\n  "action": "status_check"\n}',
    hint: 'Connect via public HTTPS gateway or tunnel exposing OLT NMS/REST API.',
  },
  {
    id: 'mikrotik',
    label: 'MikroTik',
    vendorPresets: ['RouterOS 7 REST', 'CHR Gateway', 'PPPoE Concentrator'],
    defaultPath: '/rest/system/resource',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "command": "interface/print"\n}',
    hint: 'Use RouterOS v7 HTTPS REST API behind a TLS tunnel or reverse proxy.',
  },
  {
    id: 'router',
    label: 'Router',
    vendorPresets: ['Cisco IOS-XE', 'Juniper Junos', 'BGP Core Edge', 'VyOS'],
    defaultPath: '/api/v1/bgp/peers',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "neighbor": "upstream-1"\n}',
    hint: 'Read BGP/interface telemetry or queue approved route shifts via HTTPS.',
  },
  {
    id: 'server',
    label: 'Server',
    vendorPresets: ['FreeRADIUS', 'GenieACS / TR-069', 'Linux Telemetry', 'Prometheus'],
    defaultPath: '/health',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "service": "radius"\n}',
    hint: 'Monitors RADIUS auth, TR-069 ACS, DNS, or billing app servers.',
  },
  {
    id: 'erp',
    label: 'ERP',
    vendorPresets: ['Odoo ERP', 'ERPNext', 'NetSuite', 'Custom Inventory API'],
    defaultPath: '/api/v1/inventory/summary',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "sku": "ONU-DB-6X",\n  "qty": 200\n}',
    hint: 'Syncs ONU/fiber stock levels and sends approval-gated Purchase Orders.',
  },
  {
    id: 'crm',
    label: 'CRM',
    vendorPresets: ['Custom ISP CRM', 'HubSpot', 'Salesforce', 'Freshdesk'],
    defaultPath: '/api/v1/tickets/open',
    defaultMethod: 'GET',
    defaultPayload: '{\n  "ticketId": "TCK-1024",\n  "status": "updated"\n}',
    hint: 'Connects subscriber tickets, SME leads, and renewal follow-ups.',
  },
];

export const CONNECTOR_TYPE_LABEL: Record<ConnectorDeviceType, string> = {
  olt: 'OLT',
  mikrotik: 'MikroTik',
  router: 'Router',
  server: 'Server',
  erp: 'ERP',
  crm: 'CRM',
};

export const ACCESS_LEVEL_LABEL: Record<ConnectorAccessLevel, string> = {
  none: 'No Access',
  read: 'Read',
  approval: 'Approval',
};

export function createSafeDepartmentAccess(
  type: ConnectorDeviceType
): Record<DepartmentId, ConnectorAccessLevel> {
  if (type === 'olt') {
    return {
      network_noc: 'approval',
      it_devops: 'read',
      field_support: 'read',
      hr_admin: 'none',
      sales_cms: 'none',
      finance_erp: 'none',
      legal_compliance: 'read',
    };
  }
  if (type === 'mikrotik' || type === 'router') {
    return {
      network_noc: 'approval',
      it_devops: 'approval',
      field_support: 'read',
      hr_admin: 'none',
      sales_cms: 'none',
      finance_erp: 'none',
      legal_compliance: 'read',
    };
  }
  if (type === 'server') {
    return {
      network_noc: 'read',
      it_devops: 'approval',
      field_support: 'read',
      hr_admin: 'none',
      sales_cms: 'none',
      finance_erp: 'none',
      legal_compliance: 'read',
    };
  }
  if (type === 'erp') {
    return {
      network_noc: 'none',
      it_devops: 'read',
      field_support: 'read',
      hr_admin: 'read',
      sales_cms: 'read',
      finance_erp: 'approval',
      legal_compliance: 'read',
    };
  }
  // crm
  return {
    network_noc: 'none',
    it_devops: 'read',
    field_support: 'approval',
    hr_admin: 'none',
    sales_cms: 'approval',
    finance_erp: 'read',
    legal_compliance: 'read',
  };
}

export const INITIAL_INFRA_CONNECTORS: InfrastructureConnector[] = [
  {
    id: 'conn-olt-bnw',
    name: 'Baneshwor OLT-3 NMS Gateway',
    type: 'olt',
    vendor: 'Huawei MA5800',
    baseUrl: 'https://nms-gateway.example.com',
    healthPath: '/api/v1/ont/status',
    method: 'GET',
    secretEnvName: 'OLT_GATEWAY_TOKEN',
    authHeaderType: 'bearer',
    samplePayload: '{\n  "olt": "BNW-OLT-3",\n  "action": "optical_power"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('olt'),
  },
  {
    id: 'conn-mk-core',
    name: 'Core PPPoE MikroTik CCR',
    type: 'mikrotik',
    vendor: 'RouterOS 7 REST',
    baseUrl: 'https://router-proxy.example.com',
    healthPath: '/rest/system/resource',
    method: 'GET',
    secretEnvName: 'MIKROTIK_REST_TOKEN',
    authHeaderType: 'bearer',
    samplePayload: '{\n  "router": "CCR-CORE-01"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('mikrotik'),
  },
  {
    id: 'conn-rtr-bgp',
    name: 'Upstream BGP Edge Router',
    type: 'router',
    vendor: 'Juniper Junos',
    baseUrl: 'https://edge-api.example.com',
    healthPath: '/api/v1/bgp/peers',
    method: 'GET',
    secretEnvName: 'BGP_API_TOKEN',
    authHeaderType: 'bearer',
    samplePayload: '{\n  "peer": "AS-UPSTREAM-1"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('router'),
  },
  {
    id: 'conn-srv-rad',
    name: 'RADIUS & TR-069 ACS Server',
    type: 'server',
    vendor: 'FreeRADIUS',
    baseUrl: 'https://acs-api.example.com',
    healthPath: '/health',
    method: 'GET',
    secretEnvName: 'RADIUS_API_KEY',
    authHeaderType: 'x_api_key',
    samplePayload: '{\n  "check": "auth_latency"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('server'),
  },
  {
    id: 'conn-erp-inv',
    name: 'Regional Warehouse ERP',
    type: 'erp',
    vendor: 'ERPNext',
    baseUrl: 'https://erp.example.com',
    healthPath: '/api/v1/inventory/summary',
    method: 'GET',
    secretEnvName: 'ERP_API_TOKEN',
    authHeaderType: 'bearer',
    samplePayload: '{\n  "warehouse": "Naxal Central"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('erp'),
  },
  {
    id: 'conn-crm-sup',
    name: 'Subscriber Support CRM',
    type: 'crm',
    vendor: 'Custom ISP CRM',
    baseUrl: 'https://crm.example.com',
    healthPath: '/api/v1/tickets/open',
    method: 'GET',
    secretEnvName: 'CRM_API_KEY',
    authHeaderType: 'x_api_key',
    samplePayload: '{\n  "queue": "L1-FTTH"\n}',
    enabled: true,
    departmentAccess: createSafeDepartmentAccess('crm'),
  },
];
