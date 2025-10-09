import { lazy } from 'react';



const ManageCompanyInformation = lazy(() => import('./ManageCompanyInformation'));

export const companyRoute = [
    { path: 'company', element: <ManageCompanyInformation /> },
]