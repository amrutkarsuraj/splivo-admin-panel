import { NextResponse, type NextRequest } from "next/server";

// Optimistic redirect only: requireStaff() checks the session with the API,
// and the API authorizes every call with server-side roles.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("splivo_staff")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|_next/static|_next/image|favicon.ico).*)"],
};
