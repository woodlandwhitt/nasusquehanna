/** Everything specific to the Susquehanna Area lives here. */
export const BMLT_ROOT = 'https://metrorichna.org/BMLT/main_server/';
/** "Susquehanna Area" (AR22422), part of the Free State Region. */
export const SERVICE_BODY_ID = 40;

export const FEED_URL =
  `${BMLT_ROOT}client_interface/json/?switcher=GetSearchResults&services=${SERVICE_BODY_ID}` +
  '&recursive=1&get_used_formats=1&sort_keys=weekday_tinyint,start_time';

export const HELPLINE = '1-800-317-3222';
export const AREA_SITE = 'https://www.susqna.org/';
export const MEETING_UPDATE_FORM = 'https://www.susqna.org/?page_id=3301';
export const EVENTS_PAGE = 'https://www.susqna.org/?page_id=21';
export const JFT_URL = 'https://jft.na.org/';
export const SPAD_URL = 'https://spad.na.org/';
/** Free vector map tiles, no key needed. */
export const MAP_STYLE = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

/** Public dated reading endpoint advertised by the SPAD page. */
export const SPAD_BY_DATE = SPAD_URL + 'wp-json/naws-spad/v1/reading?date=';
