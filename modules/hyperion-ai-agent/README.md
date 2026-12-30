# Hyperion AI Agent Assistant + Dashboard

This is the consolidated module package for the Hyperion AI assistant API and its dashboard UI/API. It replaces the two earlier separate upload packages; use this package as the single consolidated upload if you want one folder containing the complete assistant/dashboard layer.

## Files
- `agent.service.js` — Gemini-backed conversational assistant service.
- `agent.routes.js` — POST `/api/ai/agent` assistant endpoint.
- `dashboard.routes.js` — GET `/api/ai/agent/dashboard` dashboard data endpoint.
- `HyperionAgentDashboard.tsx` — React dashboard component.

## Suggested placement
Copy the JavaScript files into:

```text
modules/hyperion-ai-assistant-dashboard/
```

Copy the React component into:

```text
components/HyperionAgentDashboard.tsx
```

## Register the routes
In the existing Express server, import and mount both routers behind the existing authentication middleware (called `validateHandshake` in the supplied Hyperion server):

```js
import hyperionAgentRoutes from './modules/hyperion-ai-assistant-dashboard/agent.routes.js';
import hyperionAgentDashboardRoutes from './modules/hyperion-ai-assistant-dashboard/dashboard.routes.js';

app.use('/api/ai/agent', validateHandshake, hyperionAgentRoutes);
app.use('/api/ai/agent/dashboard', validateHandshake, hyperionAgentDashboardRoutes);
```

Do not keep duplicate registrations for either endpoint. The more specific dashboard path should be mounted as shown.

## Configure AI
Set `API_KEY` in the backend environment. Optional model override:

```text
HYPERION_AI_MODEL=gemini-3-flash-preview
```

The assistant request is:

```json
{ "message": "Explain this identity security issue" }
```

## Connect live dashboard data
The dashboard endpoint intentionally requires the host app to register `app.locals.hyperionAgentDashboardProvider` after its services are initialized. The provider must return real, authenticated, tenant-scoped data in this shape:

```js
app.locals.hyperionAgentDashboardProvider = async (req) => {
  // Replace with the real repository data accessors.
  const source = await getHyperionDashboardSource(req);
  return {
    identities: {
      total: source.identities.length,
      privileged: source.identities.filter(x => x.privileged).length,
    },
    risks: source.risks,
    drift: source.drift,
    generatedAt: new Date().toISOString(),
  };
};
```

`getHyperionDashboardSource` is a deliberate adapter placeholder, not an existing function. Connect it to the actual authenticated data sources. `risks` should come from `correlateRisks(identities, assets, vulnerabilities, accessRelationships)` and `drift` from `detectRolePermissionDrift(roleChanges, policies, snapshots)`. The dashboard will show a provider-unavailable state until this adapter is connected; it does not invent live metrics.

## Render the dashboard

```tsx
import HyperionAgentDashboard from './components/HyperionAgentDashboard';

// Render inside the desired authenticated page:
<HyperionAgentDashboard />
```

## Scope and safety
- The assistant explains user-provided context; it does not independently query identity systems.
- The dashboard displays data returned by the host provider; it does not itself run the TypeScript detectors.
- No identity, permission, policy, or remediation changes are executed.
- Validate authentication, tenant scoping, and authorization in the provider before returning data.
- Risk scores are prioritisation heuristics, not probabilities of compromise.
