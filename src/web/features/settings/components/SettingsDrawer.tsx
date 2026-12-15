import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { testAiConnection } from '~/web/features/settings/api';
import { toRequestSettings, type StoredSettings } from '~/web/features/settings/storage';
import { useSettingsStore } from '~/web/features/settings/store';
import { useConfigQuery } from '~/web/features/config/queries';
import { tokens } from '~/web/app/theme';

export function SettingsDrawer() {
  const config = useConfigQuery().data!;
  const settings = useSettingsStore((state) => state.settings);
  const open = useSettingsStore((state) => state.drawerOpen);
  const setOpen = useSettingsStore((state) => state.setDrawerOpen);
  const save = useSettingsStore((state) => state.save);

  const [draft, setDraft] = useState<StoredSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const testMutation = useMutation({ mutationFn: (next: StoredSettings) => testAiConnection(toRequestSettings(next)) });
  const resetTest = testMutation.reset;
  const testing = testMutation.isPending;
  const testResult = testMutation.data ?? null;

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setShowKey(false);
      resetTest();
    }
  }, [open, settings, resetTest]);

  const preset = useMemo(
    () => config.providers.find((item) => item.id === draft.provider) ?? null,
    [config.providers, draft.provider],
  );
  const isAuto = draft.provider === 'auto';
  const envConfigured = !isAuto && preset ? Boolean(config.env.configured[preset.id]) : false;
  const autoProvider = config.env.autoProviderId ? config.providers.find((item) => item.id === config.env.autoProviderId) : null;
  const cloudProviders = config.providers.filter((item) => !item.local && item.id !== 'custom');
  const localProviders = config.providers.filter((item) => item.local);
  const customProviders = config.providers.filter((item) => item.id === 'custom');
  const envProviders = config.providers.filter((item) => item.envKeys.length > 0 && item.id !== 'custom');

  const changeProvider = (id: string) => {
    resetTest();
    if (id === 'auto') {
      setDraft((previous) => ({ ...previous, provider: 'auto', model: '', baseUrl: '', apiKey: '' }));
      return;
    }
    const next = config.providers.find((item) => item.id === id);
    if (!next) return;
    setDraft((previous) => ({
      ...previous,
      provider: next.id,
      model: next.defaultModel,
      baseUrl: next.baseUrl,
      apiKey: previous.provider === next.id ? previous.apiKey : '',
    }));
  };

  const runTest = () => {
    resetTest();
    testMutation.mutate(draft);
  };

  const submit = () => {
    save(draft);
    setOpen(false);
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => setOpen(false)}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 560 },
            bgcolor: 'background.default',
            backgroundImage: 'none',
            borderLeft: `1px solid ${tokens.hairlineSoft}`,
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          p: 3,
          pb: 2.25,
          borderBottom: `1px solid ${tokens.hairlineSoft}`,
        }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            Settings
          </Typography>
          <Typography variant="h4" sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <SettingsOutlinedIcon sx={{ color: 'primary.main' }} /> AI provider
          </Typography>
        </Box>
        <IconButton
          onClick={() => setOpen(false)}
          aria-label="Close settings"
          sx={{ border: `1px solid ${tokens.hairlineSoft}` }}
        >
          <CloseRoundedIcon />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 2.25 }}>
        <Alert severity="info" icon={<LockOutlinedIcon />}>
          PasarPilot is provider-agnostic. Without an API key, reports are still generated by the{' '}
          <strong>local analysis engine</strong>. Keys are sent only to this local server and then to your chosen provider — they
          are never stored on the server.
        </Alert>

        <TextField
          select
          label="Provider"
          value={draft.provider}
          onChange={(event) => changeProvider(event.target.value)}
          slotProps={{ select: { native: true } }}
          fullWidth
        >
          <option value="auto">
            Auto {autoProvider ? `— use ${autoProvider.name} from .env` : '— no .env key yet (local engine)'}
          </option>
          <optgroup label="Cloud (bring your own key)">
            {cloudProviders.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {config.env.configured[item.id] ? ' ✓ .env' : ''}
              </option>
            ))}
          </optgroup>
          <optgroup label="Local / free (no key)">
            {localProviders.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
          {customProviders.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </TextField>

        {isAuto ? (
          <Box sx={{ p: 2.25, borderRadius: 2, border: `1px solid ${tokens.hairlineSoft}`, bgcolor: tokens.surfaceSoft }}>
            <Typography variant="subtitle1">How auto mode works</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
              The server checks <code>.env</code> keys in this order: Gemini → OpenAI → Anthropic → OpenRouter → Groq → DeepSeek →
              Mistral → xAI → Together → Cerebras. If none exists, PasarPilot automatically uses its local analysis engine.
            </Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1.75, flexWrap: 'wrap' }}>
              {envProviders.map((item) => (
                <Chip
                  key={item.id}
                  size="small"
                  label={item.name}
                  color={config.env.configured[item.id] ? 'primary' : 'default'}
                  variant={config.env.configured[item.id] ? 'filled' : 'outlined'}
                  icon={config.env.configured[item.id] ? <CheckCircleRoundedIcon sx={{ fontSize: 15 }} /> : undefined}
                />
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.75 }}>
              Want to paste a key in the browser instead of editing <code>.env</code>? Choose a specific provider above.
            </Typography>
          </Box>
        ) : preset ? (
          <>
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                border: `1px solid ${tokens.hairlineSoft}`,
                bgcolor: tokens.surfaceSoft,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
              }}
            >
              <Box>
                <Typography variant="subtitle2">{preset.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {preset.description}
                </Typography>
              </Box>
              {preset.keyUrl ? (
                <Button
                  size="small"
                  variant="outlined"
                  component="a"
                  href={preset.keyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  endIcon={<OpenInNewRoundedIcon sx={{ fontSize: 14 }} />}
                  sx={{ flex: 'none' }}
                >
                  {preset.local ? 'Info' : 'Get key'}
                </Button>
              ) : null}
            </Box>

            {envConfigured ? (
              <Alert severity="success" icon={<CheckCircleRoundedIcon />}>
                A server <code>.env</code> key for {preset.name} is detected. Leave the API key field empty to use it.
              </Alert>
            ) : null}

            {preset.requiresKey || preset.id === 'custom' ? (
              <Box>
                <TextField
                  label={preset.requiresKey ? 'API key' : 'API key (optional for local endpoints)'}
                  type={showKey ? 'text' : 'password'}
                  value={draft.apiKey}
                  onChange={(event) => {
                    setDraft((previous) => ({ ...previous, apiKey: event.target.value }));
                    resetTest();
                  }}
                  autoComplete="off"
                  fullWidth
                  placeholder={
                    envConfigured
                      ? 'Leave empty to use the .env key'
                      : preset.requiresKey
                        ? 'Paste your API key'
                        : 'Usually not required'
                  }
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <KeyOutlinedIcon sx={{ fontSize: 17 }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={() => setShowKey((value) => !value)}
                            aria-label={showKey ? 'Hide key' : 'Show key'}
                          >
                            {showKey ? (
                              <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                            ) : (
                              <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'flex-start' }}>
                  <Switch
                    size="small"
                    checked={draft.rememberKey}
                    onChange={(event) => setDraft((previous) => ({ ...previous, rememberKey: event.target.checked }))}
                    sx={{ mt: -0.5 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    Remember this key in this browser (localStorage). If off, it is kept only for this browser tab.
                  </Typography>
                </Stack>
              </Box>
            ) : (
              <Alert severity="info">
                {preset.id === 'ollama'
                  ? 'Make sure Ollama is running and the model is pulled, e.g. `ollama pull llama3.2`. No API key, no cost.'
                  : preset.id === 'lmstudio'
                    ? 'Enable "Local Server" in LM Studio and load a model. No API key, no cost.'
                    : 'This OpenAI-compatible endpoint does not require an API key.'}
              </Alert>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' },
                gap: 1.75,
              }}
            >
              <TextField
                label="Model"
                value={draft.model}
                onChange={(event) => {
                  setDraft((previous) => ({ ...previous, model: event.target.value }));
                  resetTest();
                }}
                helperText="Model names change fast — adjust to your account if needed."
                slotProps={{ htmlInput: { list: 'model-suggestions', spellCheck: false } }}
              />
              <TextField
                label="Base URL"
                value={draft.baseUrl}
                onChange={(event) => {
                  setDraft((previous) => ({ ...previous, baseUrl: event.target.value }));
                  resetTest();
                }}
                placeholder={preset.baseUrl || 'https://...'}
                helperText="Change only for proxies or custom endpoints."
                slotProps={{ htmlInput: { spellCheck: false } }}
              />
            </Box>
            <datalist id="model-suggestions">
              {preset.modelSuggestions.map((model) => (
                <option key={model} value={model} />
              ))}
            </datalist>

            <Stack direction="row" spacing={1.25} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={runTest}
                disabled={testing}
                startIcon={testing ? <CircularProgress size={15} /> : undefined}
              >
                {testing ? 'Testing connection…' : 'Test connection'}
              </Button>
              <Typography variant="caption" color="text.secondary">
                Sends one tiny request to the model.
              </Typography>
            </Stack>

            {testResult ? (
              <Alert
                severity={testResult.ok ? 'success' : 'error'}
                icon={testResult.ok ? <CheckCircleRoundedIcon /> : <ErrorOutlineRoundedIcon />}
              >
                <AlertTitle sx={{ fontSize: '0.85rem', mb: 0.2 }}>{testResult.ok ? 'Connected' : 'Connection failed'}</AlertTitle>
                {testResult.ok ? (
                  <>
                    {testResult.providerName} · {testResult.model}
                    {testResult.latencyMs ? ` · ${(testResult.latencyMs / 1000).toFixed(1)}s` : ''}
                  </>
                ) : (
                  testResult.error || 'Connection failed.'
                )}
              </Alert>
            ) : null}
          </>
        ) : null}

        <Divider sx={{ my: 0.5 }} />
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
          <LockOutlinedIcon sx={{ fontSize: 17, color: 'primary.main', mt: 0.2 }} />
          <Typography variant="caption" color="text.secondary">
            <strong>Privacy:</strong> your idea, notes, and research are sent to your chosen AI provider only when you click
            Analyze. Reports are stored in the local SQLite database on this machine. Do not use the app with sensitive personal
            data.
          </Typography>
        </Stack>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          p: 2.5,
          borderTop: `1px solid ${tokens.hairlineSoft}`,
          bgcolor: tokens.surfaceSoft,
          flexWrap: 'wrap',
        }}
      >
        {draft.apiKey ? (
          <Button size="small" color="inherit" onClick={() => setDraft((previous) => ({ ...previous, apiKey: '' }))}>
            Clear key
          </Button>
        ) : (
          <span />
        )}
        <Stack direction="row" spacing={1} sx={{ ml: 'auto' }}>
          <Button color="inherit" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained" color="primary" onClick={submit}>
            Save settings
          </Button>
        </Stack>
      </Box>
    </Drawer>
  );
}
