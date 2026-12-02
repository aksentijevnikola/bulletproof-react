import { z } from "zod";

// Avoid the eval capability probe under the production script policy.
z.config({ jitless: true });
