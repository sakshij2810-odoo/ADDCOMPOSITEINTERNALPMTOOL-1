import { customersRoutes } from "../../../views/application/management/customers/Customers.router";
import { odooConnectorRoutes } from "../../../views/application/management/odoo/OdooConnector.router";

export const managementRoutes = [
    ...customersRoutes,
    ...odooConnectorRoutes,
]
