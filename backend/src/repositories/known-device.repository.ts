import { supabase } from '../config/supabase.js';
import { unwrapVoid } from '../utils/db-result.js';

/** 처음 보는 브라우저면 true. 동일 브라우저의 재로그인은 충돌 무시로 false를 돌려준다. */
export async function rememberDevice(userId: string, deviceId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_known_devices')
    .upsert(
      { user_id: userId, device_id: deviceId },
      { onConflict: 'user_id,device_id', ignoreDuplicates: true },
    )
    .select('device_id');
  unwrapVoid({ error }, '브라우저 확인에 실패했습니다.');
  return (data?.length ?? 0) > 0;
}
