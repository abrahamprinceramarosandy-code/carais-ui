import type { components } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type Dashboard = Schemas['DashboardDto'];
export type SalesKpi = Schemas['SalesKpiDto'];
export type SalesChartPoint = Schemas['SalesChartPointDto'];
export type TopCustomer = Schemas['TopCustomerDto'];
export type TopProduct = Schemas['TopProductDto'];
export type SalesRepPerformance = Schemas['SalesRepPerformanceDto'];
export type StockAlert = Schemas['StockAlertDto'];
export type AgendaItem = Schemas['AgendaItemDto'];
export type DormantProduct = Schemas['ProductDto'];
export type AcceptedQuote = Schemas['QuoteListItemDto'];
