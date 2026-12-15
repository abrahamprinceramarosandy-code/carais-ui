import type { components, paths } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type ProductListQuery = NonNullable<paths['/api/v1/products']['get']['parameters']['query']>;
export type ProductSort = NonNullable<ProductListQuery['sort']>;
export type StockStatusFilter = NonNullable<ProductListQuery['stockStatus']>;
export type Product = Schemas['ProductDto'];
export type StockStatus = Product['stockStatus'];
export type ProductSummary = Schemas['ProductSummaryDto'];
export type CreateProductInput = Schemas['CreateProductDto'];
export type UpdateProductInput = Schemas['UpdateProductDto'];

export type MovementListQuery = NonNullable<paths['/api/v1/stock/movements']['get']['parameters']['query']>;
export type StockMovement = Schemas['StockMovementDto'];
export type MovementType = Schemas['StockMovementType'];
export type AdjustmentInput = Schemas['CreateAdjustmentDto'];

export type InventoryListQuery = NonNullable<paths['/api/v1/inventories']['get']['parameters']['query']>;
export type InventoryStatus = Schemas['InventoryStatus'];
export type InventoryListItem = Schemas['InventoryListItemDto'];
export type Inventory = Schemas['InventoryDetailDto'];
export type InventoryLine = Schemas['InventoryLineDto'];
export type CreateInventoryInput = Schemas['CreateInventoryDto'];
export type CountLineInput = Schemas['CountLineDto'];
