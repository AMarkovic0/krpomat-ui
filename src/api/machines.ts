import axios from 'axios';
import { HOST, getAuthConfig } from './config';
import { TOKEN } from '../utils';
import { handle401 } from './auth';

export const getMachines = async () => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!),
    url: HOST + '/Machines'
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    handle401(error);
    return [];
  }
};

export const addMachine = async (machine_id: string, machine_name: string, username?: string, num_of_prod?: number, phone?: string) => {
  const token = localStorage.getItem(TOKEN());
  const actualUsername = username ?? localStorage.getItem("username");

  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + '/AddMachine',
    data: {
      id: +machine_id,
      machine_name,
      username: actualUsername,
      num_of_prod: +num_of_prod!,
      phone_number: phone
    }
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return error;
  }
};

const extractApiError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string } | string | undefined;
    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object') {
      return data.message || data.error || error.message || fallback;
    }
    return error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

const postMachineUpdate = async (
  endpoint: string,
  payload: Record<string, unknown>,
  fallbackError: string
) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + endpoint,
    data: payload
  };

  try {
    const { data } = await axios.request(config);
    return data ?? {};
  } catch (error) {
    handle401(error);
    return { error: extractApiError(error, fallbackError) };
  }
};

export const editMachine = async (
  machine_id: string,
  machine_name: string,
  num_of_prod: number,
  phone: string
) =>
  postMachineUpdate(
    '/EditMachineName',
    {
      id: +machine_id,
      machine_name,
      num_of_prod: +num_of_prod,
      phone_number: phone
    },
    'Failed to update machine name and phone'
  );

export interface UpdateMachineConfigPayload {
  username?: string;
  num_of_prod?: number;
}

export const updateMachineConfig = async (
  machine_id: string,
  config: UpdateMachineConfigPayload
) => {
  const payload: Record<string, unknown> = { id: +machine_id };
  if (config.username !== undefined) payload.username = config.username;
  if (config.num_of_prod !== undefined) payload.num_of_prod = +config.num_of_prod;

  return postMachineUpdate(
    '/UpdateMachineConfig',
    payload,
    'Failed to update machine config'
  );
};

export const deleteMachine = async (machine_id: string) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + '/DeleteMachine/' + machine_id
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return error;
  }
};

export const updateMachineSlots = async (machine_id: string, slots: Record<number, string>) => {
  const token = localStorage.getItem(TOKEN());
  
  // Convert slot assignments to the format expected by the API
  // slots is { slotIndex: productKey }
  const slotData = Object.entries(slots).map(([slotIndex, productKey]) => ({
    slot: parseInt(slotIndex) + 1, // Slots are 1-indexed on the server
    product_key: productKey === 'none' ? null : productKey
  }));

  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + '/UpdateMachineSlots',
    data: {
      machine_id: +machine_id,
      slots: slotData
    }
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return { error: error.response?.data?.message || 'Failed to update machine slots' };
  }
};

export interface MachineSlotRecord {
  machine_id: number;
  slot: number;
  product_key: string;
}

export const getAllMachineSlots = async (): Promise<MachineSlotRecord[]> => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!),
    url: HOST + '/MachineSlots'
  };

  try {
    const { data } = await axios.request(config);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    handle401(error);
    return [];
  }
};

export const getMachineSlots = async (machine_id: string) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!),
    url: HOST + '/GetMachineSlots/' + machine_id
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    handle401(error);
    return { error: error.response?.data?.message || 'Failed to fetch machine slots' };
  }
};
