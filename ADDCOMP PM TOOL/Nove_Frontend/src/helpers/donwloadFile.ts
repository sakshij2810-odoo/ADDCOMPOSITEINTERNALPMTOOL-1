import axios_base_api from 'src/utils/axios-base-api';
import { getUniqueId } from './getUniqueId';
//import fs from "fs";

export const DownLoadFile = async (fileName: string | null) => {
  if (fileName) {
    const res = await axios_base_api.post(
      '/general/download-files',
      {
        type: '',
        keys: [fileName],
      },
      {
        responseType: 'arraybuffer', // Specify response type as arraybuffer to get binary data
      }
    );

    // const buffer = Buffer.from(res.data);
    //const blob = new Blob([res.data], { type: 'application/pdf' });
    const blob = new Blob([res.data], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);

    // Create a link element and simulate a click to trigger the download
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'file-' + getUniqueId()); // Set the desired file name and extension
    document.body.appendChild(link);
    link.click();

    // Clean up by revoking the URL object
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
  }
  return null;
};
