import type { components, paths } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type SupplierListItem = Schemas['SupplierListItemDto'];
/** Fournisseur choisi dans un document (liste, création rapide ou doublon) : seul l'essentiel compte. */
export type SupplierChoice = Pick<SupplierListItem, 'id' | 'name'>;
export type SupplierDetail = Schemas['SupplierDetailDto'];
export type SupplierProduct = Schemas['SupplierProductDto'];
export type CreateSupplierInput = Schemas['CreateSupplierDto'];
export type UpdateSupplierInput = Schemas['UpdateSupplierDto'];
export type SupplierListQuery = NonNullable<paths['/api/v1/suppliers']['get']['parameters']['query']>;

export type PriceRequestStatus = Schemas['PriceRequestStatus'];
export type PriceRequestListItem = Schemas['PriceRequestListItemDto'];
export type PriceRequestDetail = Schemas['PriceRequestDetailDto'];
export type PriceRequestSupplier = Schemas['PriceRequestSupplierDto'];
export type PriceRequestSupplierStatus = Schemas['PriceRequestSupplierStatus'];
export type PriceRequestLine = Schemas['PriceRequestLineDto'];
export type CreatePriceRequestInput = Schemas['CreatePriceRequestDto'];
export type UpdatePriceRequestInput = Schemas['UpdatePriceRequestDto'];
export type RecordOfferInput = Schemas['RecordOfferDto'];
export type PriceRequestComparison = Schemas['PriceRequestComparisonDto'];
export type ComparisonSupplier = Schemas['ComparisonSupplierDto'];
export type OrderFromPriceRequestInput = Schemas['OrderFromPriceRequestDto'];
export type PriceRequestListQuery = NonNullable<
  paths['/api/v1/price-requests']['get']['parameters']['query']
>;

export type PurchaseOrderStatus = Schemas['PurchaseOrderStatus'];
export type PurchaseOrderListItem = Schemas['PurchaseOrderListItemDto'];
export type PurchaseOrderDetail = Schemas['PurchaseOrderDetailDto'];
export type PurchaseOrderLine = Schemas['PurchaseOrderLineDto'];
export type PurchaseOrderLineInput = Schemas['PurchaseOrderLineInputDto'];
export type CreatePurchaseOrderInput = Schemas['CreatePurchaseOrderDto'];
export type UpdatePurchaseOrderInput = Schemas['UpdatePurchaseOrderDto'];
export type PurchaseOrderListQuery = NonNullable<
  paths['/api/v1/purchase-orders']['get']['parameters']['query']
>;

export type GoodsReceiptStatus = Schemas['GoodsReceiptStatus'];
export type GoodsReceiptListItem = Schemas['GoodsReceiptListItemDto'];
export type GoodsReceiptDetail = Schemas['GoodsReceiptDetailDto'];
export type CreateGoodsReceiptInput = Schemas['CreateGoodsReceiptDto'];
export type UpdateGoodsReceiptInput = Schemas['UpdateGoodsReceiptDto'];
export type GoodsReceiptListQuery = NonNullable<
  paths['/api/v1/goods-receipts']['get']['parameters']['query']
>;

export type PurchasePrice = Schemas['PurchasePriceDto'];
export type ProductOption = Schemas['ProductDto'];
