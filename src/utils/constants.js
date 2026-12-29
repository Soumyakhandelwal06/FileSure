export const REQUIRED_CSV_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
];

export const COMPANY_STATUS_ORDER = [
  'Active',
  'Under Liquidation',
  'Amalgamated',
  'Strike Off',
];

export const CIN_PATTERN = /^U\d{5}[A-Z]{2}\d{4}(PTC|PLC)\d{6}$/;

export const BOILERPLATE_WORDS = new Set(['india', 'private', 'limited']);
