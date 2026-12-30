import { Router } from "express";
import { generateHyperionAgentResponse } from "./agent.service.js";

const router = Router();

// Mount behind Hyperion's existing authentication middleware.
router.post("/", generateHyperionAgentResponse);

export default router;
