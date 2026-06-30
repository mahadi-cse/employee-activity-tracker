export { auth as proxy } from "@/auth";

export const config = {
  // Protect the dashboard and its sub-routes, and run on the root login page
  matcher: ["/dashboard/:path*", "/"],
};
