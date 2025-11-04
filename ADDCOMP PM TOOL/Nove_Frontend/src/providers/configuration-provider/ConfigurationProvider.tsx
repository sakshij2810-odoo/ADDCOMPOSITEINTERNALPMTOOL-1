import React from 'react';
import { LinearProgress } from '@mui/material';
import { ILoadState } from 'src/redux/store.enums';
import { useAppDispatch } from 'src/redux';
import axios_base_api, { server_base_endpoints } from 'src/utils/axios-base-api';

interface IAppConfigContext {
  companyName: string;
  logo: string;
  favIcon: string;
}

export const AppConfigurationContext = React.createContext<IAppConfigContext>({
  companyName: '',
  logo: '',
  favIcon: '',
});

export const useAppConfiguration = () => React.useContext(AppConfigurationContext);

export const AppConfigurationProvider: React.FC<{ children: React.ReactNode }> = (props) => {
  const [companyName, setCompanyName] = React.useState<string>('');
  const [logo, setLogo] = React.useState<string>('');
  const [favIcon, setFavIcon] = React.useState<string>('');
  const [loading, setLoading] = React.useState<ILoadState>(ILoadState.idle);
  // const { user } = useAuthContext();
  const dispatch = useAppDispatch();

  const fetchAppConfig = async () => {
    // Clear localStorage cache to force fresh data
    localStorage.removeItem('config');
    console.log('🔍 [CONFIG] Cleared localStorage cache');

    const localConfig = localStorage.getItem('config');

    if (localConfig) {
      const { companyName, logo, favIcon } = JSON.parse(localConfig);
      console.log('#logo1', logo);
      setCompanyName(companyName);
      setLogo(logo);
      setFavIcon(favIcon);
      setLoading(ILoadState.succeeded);
    }
    try {
      setLoading(ILoadState.pending);
      const response = await axios_base_api.get(
        server_base_endpoints.configurations.company.get_public_company_information
      );

      console.log('🔍 [CONFIG] API Response:', response.data);
      console.log('🔍 [CONFIG] Response Status:', response.status);
      console.log('🔍 [CONFIG] Response Type:', typeof response.data);
      
      // CRITICAL CHECK: Detect if we got HTML instead of JSON (even with status 200)
      const responseString = String(response.data).toLowerCase();
      if (typeof response.data === 'string' && (
        responseString.includes('<!doctype html') || 
        responseString.includes('<html') ||
        responseString.includes('<head>')
      )) {
        const htmlError = new Error('Backend services not running - received HTML instead of JSON');
        (htmlError as any).isHTMLResponse = true;
        (htmlError as any).originalResponse = response;
        
        console.error('🚨 [CONFIG] CRITICAL ERROR: Backend returned HTML instead of JSON!');
        console.error('🚨 [CONFIG] Status Code:', response.status, '(This should be 503, not 200!)');
        console.error('🚨 [CONFIG] This means the proxy failed and static files were served.');
        console.error('🚨 [CONFIG] Backend services are NOT running!');
        console.error('🚨 [CONFIG] API endpoint:', server_base_endpoints.configurations.company.get_public_company_information);
        console.error('🚨 [CONFIG] HTML Response Preview:', response.data.substring(0, 200));
        
        throw htmlError;
      }
      
      if (!response.data.success || !response.data.data) {
        console.error('🚨 [CONFIG] Invalid API response format:', response.data);
        throw new Error('Invalid API response format');
      }

      const companyData = response.data.data;
      console.log('🔍 [CONFIG] Company Data:', companyData);
      console.log('🔍 [CONFIG] Preview Logo:', companyData.preview_logo);
      console.log('🔍 [CONFIG] Preview Favicon:', companyData.preview_fav_icon);

      const configData = {
        companyName: companyData.company_name,
        logo: companyData.preview_logo,
        favIcon: companyData.preview_fav_icon,
      };

      console.log('🔍 [CONFIG] Config Data:', configData);

      setCompanyName(configData.companyName);
      setLogo(configData.logo);
      setFavIcon(configData.favIcon);
      localStorage.setItem('config', JSON.stringify(configData));
      setLoading(ILoadState.succeeded);
    } catch (err: any) {
      setLoading(ILoadState.failed);
      
      console.error('❌ [CONFIG] Failed to fetch company information:');
      console.error('❌ [CONFIG] Error Type:', err.name);
      console.error('❌ [CONFIG] Error Message:', err.message);
      
      // Check if this is an HTML response error we explicitly threw
      if ((err as any).isHTMLResponse) {
        console.error('🚨 [CONFIG] Confirmed: HTML response detected (backend services down)');
        return;
      }
      
      if (err.response) {
        // Server responded with error
        console.error('❌ [CONFIG] Response Status:', err.response.status);
        console.error('❌ [CONFIG] Response Headers:', err.response.headers);
        console.error('❌ [CONFIG] Response Data:', err.response.data);
        console.error('❌ [CONFIG] Response Data Type:', typeof err.response.data);
        
        // Check if we got HTML instead of JSON in error response
        const errorString = String(err.response.data).toLowerCase();
        if (typeof err.response.data === 'string' && (
          errorString.includes('<!doctype html') ||
          errorString.includes('<html') ||
          errorString.includes('<head>')
        )) {
          console.error('🚨 [CONFIG] CRITICAL: Backend returned HTML instead of JSON!');
          console.error('🚨 [CONFIG] This means the backend service is not running or proxy failed.');
          console.error('🚨 [CONFIG] API endpoint:', server_base_endpoints.configurations.company.get_public_company_information);
          console.error('🚨 [CONFIG] HTML Error Preview:', err.response.data.substring(0, 200));
        }
      } else if (err.request) {
        // Request made but no response
        console.error('❌ [CONFIG] No response received from backend');
        console.error('❌ [CONFIG] Request:', err.request);
        console.error('🚨 [CONFIG] CRITICAL: Backend service is not responding!');
      } else {
        // Request setup error
        console.error('❌ [CONFIG] Request setup error:', err.message);
      }
      
      console.error('❌ [CONFIG] Full Error Object:', err);
      //   dispatch(
      //     showMessage({
      //       type: "error",
      //       message: err.response.data.message,
      //       displayAs: "snackbar",
      //     })
      //   );
    }
  };

  React.useEffect(() => {
    fetchAppConfig();
  }, []);

  // if (!user.isLogin) {
  //   return <>{props.children}</>;
  // }

  // if (loading !== ILoadState.succeeded) {
  //     return <LinearProgress />;
  // }

  return (
    <AppConfigurationContext.Provider value={{ companyName, logo, favIcon }}>
      {props.children}
    </AppConfigurationContext.Provider>
  );
};
