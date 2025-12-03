import type { MapRef } from 'react-map-gl';

import MapGL from 'react-map-gl';
import { forwardRef } from 'react';

import { CONFIG } from 'src/config-global';

// ----------------------------------------------------------------------

type MapComponentProps = {
  [key: string]: any;
};

export const Map = forwardRef<MapRef, MapComponentProps>(({ ...other }, ref) => (
  <MapGL ref={ref} mapboxAccessToken={CONFIG.mapboxApiKey} {...other} />
));
