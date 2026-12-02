import { parsePublicEnv } from "./public-env";

export const env = parsePublicEnv(import.meta.env, __LOCAL_DEV_SERVER__ && import.meta.env.DEV);
