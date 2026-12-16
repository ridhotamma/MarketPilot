import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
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
import { NumberInput } from '~/web/components/ui/NumberInput';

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

  const toggleChannel = (channel: Channel) => {
    setChannels((previous) =>
      previous.includes(channel) ? previous.filter((item) => item !== channel) : [...previous, channel],
    );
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
    <Card component="form" onSubmit={submit} noValidate sx={{ p: { xs: 2.25, sm: 3 } }}>
      <Stack spacing={2}>
        <TextField
          id="idea"
          label="Business idea"
          placeholder="e.g. Launch a subscription meal-prep service for busy professionals"
          multiline
          minRows={3}
          value={idea}
          inputRef={ideaRef}
          slotProps={{ htmlInput: { maxLength: 400 }, inputLabel: { shrink: true } }}
          onChange={(event) => {
            setIdea(event.target.value);
            if (error) setError(null);
          }}
          helperText={`${idea.length}/400`}
        />

        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 1.75 }}
        >
          <TextField select label="Business model" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <MenuItem value="auto">Auto-detect</MenuItem>
            {config.categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Location"
            placeholder="City, region, or market"
            value={location}
            onChange={(event) => {
              setLocation(event.target.value);
              if (error) setError(null);
            }}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
            Sales channels
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {CHANNELS.map((channel) => (
              <ToggleButton
                key={channel}
                value={channel}
                selected={channels.includes(channel)}
                onClick={() => toggleChannel(channel)}
              >
                {CHANNEL_LABELS[channel]}
              </ToggleButton>
            ))}
          </Stack>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' },
            gap: 1.75,
            maxWidth: { sm: 420 },
          }}
        >
          <NumberInput label="Starting budget" value={budget} onChange={setBudget} max={1_000_000_000} />
        </Box>

        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              More options
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ pt: 0 }}>
            <Stack spacing={1.75}>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' },
                  gap: 1.75,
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
                  slotProps={{ htmlInput: { maxLength: 2, spellCheck: false } }}
                />
                <NumberInput
                  label="Target price (optional)"
                  value={targetPrice}
                  onChange={setTargetPrice}
                  max={1_000_000_000}
                  placeholder="0"
                  ariaLabel="Target selling price (optional)"
                />
              </Box>
              <TextField
                label="Areas to compare (optional)"
                placeholder="Downtown, North Side, Riverside"
                value={areasText}
                onChange={(event) => setAreasText(event.target.value)}
              />
              <TextField
                label="Notes (optional)"
                placeholder="Existing leads, timeline, constraints…"
                multiline
                minRows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 800 } }}
              />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.75 }}>
                  Manual signals (optional)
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
                                  <LinkRoundedIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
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
                        sx={{ color: 'text.secondary', mt: 0.25 }}
                      >
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
                {manual.length < 3 ? (
                  <Button
                    variant="text"
                    startIcon={<AddRoundedIcon />}
                    onClick={() => setManual((previous) => [...previous, { url: '', text: '' }])}
                    sx={{ mt: 0.5, ml: -0.75 }}
                  >
                    Add manual signal
                  </Button>
                ) : null}
              </Box>
              <FormControlLabel
                control={<Switch checked={refresh} onChange={(event) => setRefresh(event.target.checked)} />}
                label={
                  <Typography variant="body2" color="text.secondary">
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

        <Button type="submit" variant="contained" color="primary" fullWidth sx={{ py: 1.15, mt: 0.5 }}>
          Analyze idea
        </Button>
      </Stack>
    </Card>
  );
}
