import React from "react";
import { appNavbarMenuData, INavbarMenu, INavbarMenuItem } from "src/layouts/config-nav-main-app";
import { useAuthContext } from "src/auth/hooks";

export const useSecureMenuList = () => {
  const { accessibleModules } = useAuthContext();

  // Extract accessible module keys
  const accessibleModuleIds = React.useMemo(() => {
    console.log('🔐 [SECURE MENU] accessibleModules:', accessibleModules);
    console.log('🔐 [SECURE MENU] accessibleModules count:', accessibleModules?.length);
    
    // Debug: Check for Main Table specifically
    const mainTableModule = accessibleModules.find((mod) => 
      mod.module_key?.includes('Main Table') || mod.submodule_name?.includes('Main Table')
    );
    console.log('🔐 [SECURE MENU] Main Table module found:', mainTableModule);
    
    const filtered = accessibleModules.filter((mod) => {
      const showModule = mod.show_module;
      const passes = showModule === 1 || String(showModule) === '1' || Boolean(showModule) === true;
      if (!passes) {
        console.log('🔐 [SECURE MENU] Module filtered out (show_module):', mod.module_key, 'show_module:', mod.show_module, 'type:', typeof mod.show_module);
      }
      return passes;
    });
    const keys = filtered.map((mod) => mod.module_key);
    console.log('🔐 [SECURE MENU] accessibleModuleIds:', keys);
    
    // Debug: Check if Main Table key is in the final list
    const hasMainTable = keys.some((k) => k?.includes('Main Table'));
    console.log('🔐 [SECURE MENU] Has Main Table in keys:', hasMainTable);
    
    return keys;
  }, [accessibleModules]);

  // Filter menu items based on module access
  const filterMenuItems = (items: INavbarMenuItem[]): INavbarMenuItem[] => {
    return items.map((item) => {
      const filteredChildren = item.children ? filterMenuItems(item.children).filter((child) => child.allowFullAccess || child.modules.some((id) => accessibleModuleIds.includes(id))) : [];

      return {
        ...item,
        children: filteredChildren.length > 0 ? filteredChildren : undefined,
      };
    }).filter((item) => {
      const hasFullAccess = item.allowFullAccess;
      const hasModuleAccess = item.modules.some((id) => accessibleModuleIds.includes(id));
      const hasChildren = item.children && item.children.length > 0;
      const passes = hasFullAccess || hasModuleAccess || hasChildren;
      if (!passes && item.modules.length > 0) {
        console.log('🔐 [SECURE MENU] Item filtered out:', item.title, 'modules:', item.modules, 'accessibleModuleIds includes?:', item.modules.map(m => ({key: m, included: accessibleModuleIds.includes(m)})));
      }
      return passes;
    });
  };

  // Filter top-level menus
  const filterMenus = (menus: INavbarMenu[]): INavbarMenu[] => {
    return menus.map((menu) => ({
      ...menu,
      items: filterMenuItems(menu.items),
    })).filter((menu) => menu.items.length > 0);
  };

  return React.useMemo(() => {
    return filterMenus(appNavbarMenuData);
  }, [accessibleModuleIds]);

};
