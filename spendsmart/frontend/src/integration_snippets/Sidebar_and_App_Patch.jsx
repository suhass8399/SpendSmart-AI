// 1. Add this navigation item to your existing Sidebar component's menu array:
export const BILL_GENERATION_NAV_ITEM = {
  name: "Bill Generation",
  path: "/bill-generation",
  badge: "2.0",
};

// 2. Register the protected route in your existing App.jsx / Router without touching other routes:
// import BillGeneration from "./pages/BillGeneration";
// <Route path="/bill-generation" element={<ProtectedRoute><BillGeneration /></ProtectedRoute>} />
