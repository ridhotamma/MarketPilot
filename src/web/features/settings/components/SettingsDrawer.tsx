import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Drawer,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link,
  ListSubheader,
  MenuItem,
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

  const patchDraft = (patch: Partial<StoredSettings>) => {
    setDraft((previous) => ({ ...previous, ...patch }));
    resetTest();
  };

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
            width: { xs: '100%', sm: 420 },
            bgcolor: 'background.paper',
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          px: 2.5,
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Typography variant="h5" component="h2">
          AI settings
        </Typography>
        <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close settings">
          <CloseRoundedIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          select
          label="Provider"
          value={draft.provider}
          onChange={(event) => changeProvider(event.target.value)}
          fullWidth
        >
          <MenuItem value="auto">Auto</MenuItem>
          <ListSubheader>Cloud providers</ListSubheader>
          {cloudProviders.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.name}
              {config.env.configured[item.id] ? ' ✓' : ''}
            </MenuItem>
          ))}
          <ListSubheader>Local / free</ListSubheader>
          {localProviders.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.name}
            </MenuItem>
          ))}
          {customProviders.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {item.name}
            </MenuItem>
          ))}
        </TextField>

        {isAuto ? (
          <Typography variant="body2" color="text.secondary">
            {autoProvider
              ? `Using ${autoProvider.name} from the server .env when available.`
              : 'No server key configured. Choose a provider above to add one, or continue with the local engine.'}
          </Typography>
        ) : preset ? (
          <>
            <Box>
              <Typography variant="body2" color="text.secondary">
                {preset.description}
              </Typography>
              {preset.keyUrl ? (
                <Link
                  href={preset.keyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ display: 'inline-block', mt: 0.5, fontSize: '0.78rem' }}
                >
                  {preset.local ? 'Learn more' : 'Get an API key'}
                </Link>
              ) : null}
            </Box>

            {envConfigured ? (
              <Typography variant="caption" sx={{ color: 'success.main' }}>
                A server .env key is configured. Leave the key field empty to use it.
              </Typography>
            ) : null}

            {preset.requiresKey || preset.id === 'custom' ? (
              <Box>
                <TextField
                  label={preset.requiresKey ? 'API key' : 'API key (optional)'}
                  type={showKey ? 'text' : 'password'}
                  value={draft.apiKey}
                  onChange={(event) => patchDraft({ apiKey: event.target.value })}
                  autoComplete="off"
                  fullWidth
                  placeholder={envConfigured ? 'Using server .env key' : 'Paste your API key'}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <KeyOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} />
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
                <FormControlLabel
                  sx={{ mt: 0.5, ml: -0.5 }}
                  control={
                    <Switch
                      size="small"
                      checked={draft.rememberKey}
                      onChange={(event) => patchDraft({ rememberKey: event.target.checked })}
                    />
                  }
                  label={
                    <Typography variant="caption" color="text.secondary">
                      Remember key in this browser
                    </Typography>
                  }
                />
              </Box>
            ) : null}

            <Stack spacing={1.5}>
              <Autocomplete
                freeSolo
                options={preset.modelSuggestions}
                value={draft.model}
                onChange={(_, value) => patchDraft({ model: typeof value === 'string' ? value : '' })}
                onInputChange={(_, value, reason) => {
                  if (reason === 'input' || reason === 'clear') patchDraft({ model: value });
                }}
                renderInput={(params) => <TextField {...params} label="Model" />}
              />
              <TextField
                label="Base URL"
                value={draft.baseUrl}
                onChange={(event) => patchDraft({ baseUrl: event.target.value })}
                placeholder={preset.baseUrl || 'https://...'}
                slotProps={{ htmlInput: { spellCheck: false } }}
              />
            </Stack>

            <Button
              variant="outlined"
              onClick={runTest}
              disabled={testing}
              startIcon={testing ? <CircularProgress size={14} /> : undefined}
              sx={{ alignSelf: 'flex-start' }}
            >
              {testing ? 'Testing…' : 'Test connection'}
            </Button>

            {testResult ? (
              <Alert
                severity={testResult.ok ? 'success' : 'error'}
                icon={testResult.ok ? <CheckCircleRoundedIcon /> : <ErrorOutlineRoundedIcon />}
              >
                {testResult.ok
                  ? `Connected · ${testResult.providerName} · ${testResult.model}`
                  : testResult.error || 'Connection failed.'}
              </Alert>
            ) : null}
          </>
        ) : null}

        <Typography variant="caption" color="text.secondary" sx={{ mt: 'auto', pt: 1 }}>
          Keys stay in this browser. Reports are stored locally.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: 2.5,
          py: 2,
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          flexWrap: 'wrap',
        }}
      >
        {draft.apiKey ? (
          <Button variant="text" color="inherit" onClick={() => patchDraft({ apiKey: '' })}>
            Clear key
          </Button>
        ) : (
          <Box />
        )}
        <Stack direction="row" spacing={1} sx={{ ml: 'auto' }}>
          <Button variant="text" color="inherit" onClick={() => setOpen(false)}>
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
