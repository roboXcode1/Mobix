// Shapes returned by the Mobix API. Keep in step with the C# classes in Tier_X_App.BLL/DTOs.
export interface User {
  id: string; name: string; email: string; role: "Customer" | "Employee"; phone: string | null;
  employeeId: number | null; branchId: number | null; designation: string | null;
}
export interface Company { id: number; name: string; address: string; phone: string; email: string }
export interface Branch { id: number; name: string; address: string; phone: string; companyId: number; companyName: string | null }
export interface Employee {
  id: number; userId: string; name: string | null; email: string | null; phone: string | null;
  branchId: number; branchName: string | null; designation: string;
}
export interface NamedItem { id: number; name: string }
export interface BranchStock { branchId: number; branchName: string | null; quantity: number }
/** What tells one version of a product from another. */
export interface VariantAttributes { sku: string; color: string; ram: string | null; storage: string | null }
export interface ProductVariant extends VariantAttributes {
  id: number; productId: number; productName: string | null; price: number; totalAvailableStock: number; stocks: BranchStock[];
}
export interface Product {
  id: number; name: string; model: string; description: string | null; imageUrl: string | null;
  brandId: number; brandName: string | null; categoryId: number; categoryName: string | null;
  minPrice: number; maxPrice: number; totalAvailableStock: number; isAvailable: boolean; isActive: boolean; variants: ProductVariant[];
}
export interface Stock extends VariantAttributes {
  id: number; productVariantId: number; productId: number; productName: string | null; productModel: string | null;
  price: number; branchId: number; branchName: string | null; quantity: number;
}
export interface LineItem extends VariantAttributes {
  id: number; productVariantId: number; productId: number; productName: string | null; productModel: string | null;
  unitPrice: number; quantity: number; subtotal: number;
}
export interface Cart { id: number; customerId: string; createdAt: string; status: string; items: LineItem[]; totalAmount: number }
export type OrderStatus = "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Rejected" | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded" | "Cancelled";
export interface Payment { id: number; orderId: number; amount: number; paymentMethod: string; transactionId: string | null; status: PaymentStatus; paidAt: string | null }
export interface Order {
  id: number; customerId: string | null; customerName: string | null; branchId: number; branchName: string | null;
  employeeId: number | null; employeeName: string | null; orderDate: string; totalAmount: number; status: OrderStatus; shippingAddress: string | null; orderItems: LineItem[]; payments: Payment[];
}
export interface CustomerDashboard {
  totalOrders: number; pendingOrders: number; completedOrders: number; cartItemCount: number;
  recentOrders: Order[]; recentPayments: Payment[];
}
export interface EmployeeDashboard {
  branchId: number; totalProducts: number; totalBranchStockQuantity: number; lowStockProductCount: number;
  pendingOrderCount: number; processingOrderCount: number; deliveredOrderCount: number; totalBranchSales: number; recentOrders: Order[];
}
export interface ManagerDashboard {
  branchId: number; totalBranchEmployees: number; totalBranchStockQuantity: number; lowStockProducts: Stock[];
  totalBranchOrders: number; orderStatusBreakdown: Partial<Record<OrderStatus, number>>; totalBranchSales: number; deliveredSales: number;
}

// Request bodies
export type CompanyInput = Omit<Company, "id">;
export type BranchInput = Omit<Branch, "id" | "companyName">;
export interface ProductInput {
  name: string; model: string; description: string | null; imageUrl: string | null; brandId: number; categoryId: number;
}
export type VariantInput = VariantAttributes & { price: number };
export type NewProductInput = ProductInput & { variants: VariantInput[] };
export interface RegisterInput { name: string; email: string; password: string; phone: string | null }
export interface EmployeeInput extends RegisterInput { designation: string }
export interface ManagerInput extends RegisterInput { branchId: number }
export interface SaleItemInput { productVariantId: number; quantity: number }
export interface PaymentInput { orderId: number; paymentMethod: string; transactionId: string | null }
