import { Suspense } from "react";
import { Outlet } from "react-router";
import { SplashScreen } from "src/components/loading-screen";
import { PublicLayout } from "src/layouts/public";

// TODO: Leads module removed - public routes array currently empty
// Add new public routes here if needed in the future
const publicRoutes: any[] = [];

export const publicNavRoutes = [
    {
        path: 'public',
        element: (
            <Suspense fallback={<SplashScreen />}>
                <PublicLayout>
                    <Outlet />
                </PublicLayout>
            </Suspense>
        ),
        children: publicRoutes,
    },
];