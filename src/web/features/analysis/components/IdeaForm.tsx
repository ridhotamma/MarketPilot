import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  Chip,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  Typography,
} from '@mui/material';
import { useMemo, useRef, useState } from 'react';
import type { AppConfig } from '~/shared/types';
import { CHANNEL_LABELS, CHANNELS, type Channel, type IdeaBrief, type ManualSignalInput } from '~/shared/types';
import { detectTemplate } from '~/shared/data/templates';
import { tokens } from '~/web/app/theme';
import { NumberInput } from '~/web/components/ui/NumberInput';

const BUDGET_PRESETS = [1_000, 5_000, 10_000, 25_000, 50_000];
const DEFAULT_BUDGET = 10_000;

interface IdeaFormProps {
  config: AppConfig;
  initialBrief: IdeaBrief | null;
  onSubmit: (brief: IdeaBrief, refresh: boolean) => void;
}

export function IdeaForm({ config, initialBrief, onSubmit }: IdeaFormProps) {
  const [idea, setIdea] = useState(initialBrief?.idea ?? '');
  const [categoryId, setCategoryId] = useState(
    initialBrief?.categoryId && config.categories.some((category) => category.id === initialBrief.categoryId)
      ? initialBrief.categoryId
      : 'auto',
  );
  const [location, setLocation] = useState(initialBrief?.location ?? '');
  const [regionCode, setRegionCode] = useState(initialBrief?.regionCode ?? 'US');
  const [areasText, setAreasText] = useState(initialBrief?.areas?.join(', ') ?? '');
  const [channels, setChannels] = useState<Channel[]>(
    initialBrief?.channels && initialBrief.channels.length > 0 ? initialBrief.channels : ['online', 'in-person', 'delivery'],
  );
  const [budget, setBudget] = useState(initialBrief?.budget ?? DEFAULT_BUDGET);
  const [targetPrice, setTargetPrice] = useState(initialBrief?.targetPrice ?? 0);
  const [notes, setNotes] = useState(initialBrief?.notes ?? '');
  const [manual, setManual] = useState<{ url: string; text: string }[]>(
    (initialBrief?.manualSignals ?? []).map((signal) => ({ url: signal.url ?? '', text: signal.text ?? '' })),
  );
  const [refresh, setRefresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement | null>(null);

  const detectedTemplate = useMemo(() => detectTemplate(idea || ''), [idea]);
  const categoryLabel =
    categoryId === 'auto'
      ? detectedTemplate.label
      : (config.categories.find((category) => category.id === categoryId)?.label ?? detectedTemplate.label);

  const toggleChannel = (channel: Channel) => {
    setChannels((previous) =>
      previous.includes(channel) ? previous.filter((item) => item !== channel) : [...previous, channel],
    );
  };

  const applyExample = (example: AppConfig['examples'][number]) => {
    setIdea(example.idea);
    setCategoryId(example.categoryId);
    setError(null);
    requestAnimationFrame(() => ideaRef.current?.focus());
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = idea.trim();
    if (trimmed.length < 3) {
      setError('Describe your business idea in at least 3 characters.');
      ideaRef.current?.focus();
      return;
    }
    const trimmedLocation = location.replace(/\s+/g, ' ').trim();
    if (!trimmedLocation) {
      setError('Enter a location (city, region, or market area).');
      return;
    }
    const normalizedRegion = regionCode.trim().toUpperCase() || 'US';
    if (!/^[A-Z]{2}$/.test(normalizedRegion)) {
      setError('Region code must be a 2-letter ISO country code, e.g. US.');
      return;
    }
    if (channels.length === 0) {
      setError('Choose at least one sales channel.');
      return;
    }
    const areas = areasText
      .split(/[,\n;]+/)
      .map((value) => value.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const manualSignals: ManualSignalInput[] = manual
      .map((row) => ({ url: row.url.trim(), text: row.text.trim() }))
      .filter((row) => row.url || row.text)
      .map((row) => ({ ...(row.url ? { url: row.url } : {}), ...(row.text ? { text: row.text } : {}) }));
    setError(null);
    onSubmit(
      {
        idea: trimmed,
        categoryId: categoryId === 'auto' ? detectedTemplate.id : categoryId,
        location: trimmedLocation,
        regionCode: normalizedRegion,
        budget,
        ...(targetPrice > 0 ? { targetPrice } : {}),
        channels,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(manualSignals.length > 0 ? { manualSignals } : {}),
        ...(areas.length > 0 ? { areas } : {}),
      },
      refresh,
    );
  };

  return (
    <Card
      component="form"
      onSubmit={submit}
      noValidate
      sx={{ p: { xs: 2, sm: 2.75 }, borderRadius: 3, bgcolor: 'background.paper', minWidth: 0 }}
    >
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ fontFamily: "'Figtree Variable', Figtree, sans-serif", fontWeight: 800, fontSize: '1.05rem', lineHeight: 1.25 }}
          >
            Analyze an idea
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem' }}>
            Add a few details, then run research.
          </Typography>
        </Box>
        <Chip
          size="small"
          icon={<AutoAwesomeRoundedIcon sx={{ fontSize: 13 }} />}
          label={config.env.autoProviderId ? 'AI ready' : 'No key needed'}
          variant="outlined"
          color={config.env.autoProviderId ? 'primary' : 'default'}
          sx={{ flex: 'none' }}
        />
      </Stack>

      <Stack spacing={1.75}>
        <TextField
          id="idea"
          label="Business idea"
          placeholder="e.g. Launch a subscription meal-prep service for busy professionals"
          multiline
          minRows={2}
          value={idea}
          inputRef={ideaRef}
          slotProps={{ htmlInput: { maxLength: 400 }, inputLabel: { shrink: true } }}
          onChange={(event) => {
            setIdea(event.target.value);
            if (error) setError(null);
          }}
          helperText={
            <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <span>Specific offers, prices, or buyers improve the result.</span>
              <span>{idea.length}/400</span>
            </Box>
          }
        />

        <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.72rem', mr: 0.5 }}>
            Examples
          </Typography>
          {config.examples.slice(0, 4).map((example) => (
            <Chip
              key={example.categoryId}
              label={example.label}
              size="small"
              variant="outlined"
              onClick={() => applyExample(example)}
              sx={{ bgcolor: tokens.surfaceSoft, '&:hover': { bgcolor: 'primary.light', borderColor: 'primary.main' } }}
            />
          ))}
        </Stack>

        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 1.5 }}
        >
          <TextField
            select
            label="Business model"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            helperText={`Detected: ${categoryLabel}`}
          >
            <MenuItem value="auto">Auto-detect</MenuItem>
            {config.categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Location"
            placeholder="City, region, or market area"
            value={location}
            onChange={(event) => {
              setLocation(event.target.value);
              if (error) setError(null);
            }}
            helperText="Free text — works for any city or market."
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(120px, 0.35fr) minmax(0, 1fr)' },
            gap: 1.5,
          }}
        >
          <TextField
            label="Region code"
            value={regionCode}
            onChange={(event) =>
              setRegionCode(
                event.target.value
                  .toUpperCase()
                  .replace(/[^A-Z]/g, '')
                  .slice(0, 2),
              )
            }
            helperText="ISO country code for news & trends"
            slotProps={{ htmlInput: { maxLength: 2, spellCheck: false } }}
          />
          <TextField
            label="Areas to compare (optional)"
            placeholder="Downtown, North Side, Riverside"
            value={areasText}
            onChange={(event) => setAreasText(event.target.value)}
            helperText="Comma-separated candidate areas; defaults to the location"
          />
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75, fontWeight: 700 }}>
            Sales channels
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {CHANNELS.map((channel) => {
              const selected = channels.includes(channel);
              return (
                <ToggleButton
                  key={channel}
                  value={channel}
                  selected={selected}
                  onClick={() => toggleChannel(channel)}
                  size="small"
                  sx={{ gap: 0.5 }}
                >
                  {selected ? <CheckRoundedIcon sx={{ fontSize: 13 }} /> : <AddRoundedIcon sx={{ fontSize: 13 }} />}
                  {CHANNEL_LABELS[channel]}
                </ToggleButton>
              );
            })}
          </Stack>
        </Box>

        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 1.5 }}
        >
          <Box>
            <NumberInput label="Starting budget" value={budget} onChange={setBudget} max={1_000_000_000} />
            <Stack direction="row" spacing={0.5} useFlexGap sx={{ mt: 0.75, flexWrap: 'wrap' }}>
              {BUDGET_PRESETS.map((preset) => (
                <Chip
                  key={preset}
                  size="small"
                  label={`${preset / 1_000}K`}
                  variant={budget === preset ? 'filled' : 'outlined'}
                  color={budget === preset ? 'primary' : 'default'}
                  onClick={() => setBudget(preset)}
                  sx={{ height: 22, fontSize: '0.62rem' }}
                />
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, fontSize: '0.66rem' }}>
              All amounts are shown in your local currency context.
            </Typography>
          </Box>
          <NumberInput
            label="Target price (optional)"
            value={targetPrice}
            onChange={setTargetPrice}
            max={1_000_000_000}
            placeholder="0"
            ariaLabel="Target selling price (optional)"
          />
        </Box>

        <Accordion sx={{ boxShadow: 'none' }}>
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon />}
            sx={{ minHeight: 40, px: 1.25, '& .MuiAccordionSummary-content': { my: 0.5 } }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem' }}>
              Notes & manual signals (optional)
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 1.25, pt: 0.25 }}>
            <Stack spacing={1.5}>
              <TextField
                label="Notes"
                placeholder="Existing leads, launch timeline, constraints…"
                multiline
                minRows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 800 }, inputLabel: { shrink: true } }}
              />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem', mb: 0.25 }}>
                  Manual signals{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    (max. 3)
                  </Typography>
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontSize: '0.7rem' }}>
                  Public article links or pasted summaries from reviews, social media, or customer interviews.
                </Typography>
                <Stack spacing={1}>
                  {manual.map((row, index) => (
                    <Stack key={index} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                      <Stack spacing={0.75} sx={{ flex: 1, minWidth: 0 }}>
                        <TextField
                          placeholder="https://article-or-review-link"
                          value={row.url}
                          onChange={(event) =>
                            setManual((previous) =>
                              previous.map((item, i) => (i === index ? { ...item, url: event.target.value } : item)),
                            )
                          }
                          slotProps={{
                            input: {
                              startAdornment: (
                                <InputAdornment position="start">
                                  <LinkRoundedIcon sx={{ fontSize: 16 }} />
                                </InputAdornment>
                              ),
                            },
                          }}
                        />
                        <TextField
                          placeholder="Or paste a review / field note"
                          multiline
                          minRows={1}
                          value={row.text}
                          onChange={(event) =>
                            setManual((previous) =>
                              previous.map((item, i) => (i === index ? { ...item, text: event.target.value } : item)),
                            )
                          }
                        />
                      </Stack>
                      <IconButton
                        size="small"
                        aria-label="Remove manual signal"
                        onClick={() => setManual((previous) => previous.filter((_, i) => i !== index))}
                        sx={{ color: 'text.secondary', mt: 0.25, '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
                {manual.length < 3 ? (
                  <Button
                    size="small"
                    startIcon={<AddRoundedIcon />}
                    onClick={() => setManual((previous) => [...previous, { url: '', text: '' }])}
                    sx={{ mt: 0.5 }}
                  >
                    Add signal
                  </Button>
                ) : null}
              </Box>
              <FormControlLabel
                control={<Switch size="small" checked={refresh} onChange={(event) => setRefresh(event.target.checked)} />}
                label={
                  <Typography variant="body2" sx={{ fontSize: '0.78rem' }}>
                    Skip cache and fetch fresh data
                  </Typography>
                }
              />
            </Stack>
          </AccordionDetails>
        </Accordion>

        {error ? (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        ) : null}

        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
          endIcon={<ArrowForwardRoundedIcon />}
          sx={{ py: 1.1 }}
        >
          Analyze idea
        </Button>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <LockOutlinedIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
            Local-first · keys are never stored on the server
          </Typography>
        </Stack>
      </Stack>
    </Card>
  );
}
