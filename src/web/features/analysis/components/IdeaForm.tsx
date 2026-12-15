import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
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
import { detectCategory } from '~/shared/data/categories';
import { NumberInput } from '~/web/components/ui/NumberInput';
import { tokens } from '~/web/app/theme';

const BUDGET_PRESETS = [5_000_000, 10_000_000, 15_000_000, 30_000_000, 50_000_000];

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
  const [channels, setChannels] = useState<Channel[]>(
    initialBrief?.channels && initialBrief.channels.length > 0 ? initialBrief.channels : ['takeaway', 'delivery', 'dine-in'],
  );
  const [budget, setBudget] = useState(initialBrief?.budget ?? 15_000_000);
  const [targetPrice, setTargetPrice] = useState(initialBrief?.targetPrice ?? 0);
  const [notes, setNotes] = useState(initialBrief?.notes ?? '');
  const [manual, setManual] = useState<{ url: string; text: string }[]>(
    (initialBrief?.manualSignals ?? []).map((signal) => ({ url: signal.url ?? '', text: signal.text ?? '' })),
  );
  const [refresh, setRefresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ideaRef = useRef<HTMLTextAreaElement | null>(null);

  const detectedCategory = useMemo(() => detectCategory(idea || ''), [idea]);
  const categoryLabel =
    categoryId === 'auto'
      ? detectedCategory.label
      : (config.categories.find((category) => category.id === categoryId)?.label ?? detectedCategory.label);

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
    if (channels.length === 0) {
      setError('Choose at least one sales channel (for example takeaway or delivery).');
      return;
    }
    const manualSignals: ManualSignalInput[] = manual
      .map((row) => ({ url: row.url.trim(), text: row.text.trim() }))
      .filter((row) => row.url || row.text)
      .map((row) => ({ ...(row.url ? { url: row.url } : {}), ...(row.text ? { text: row.text } : {}) }));
    setError(null);
    onSubmit(
      {
        idea: trimmed,
        categoryId: categoryId === 'auto' ? detectedCategory.id : categoryId,
        city: 'Bandung City',
        budget,
        ...(targetPrice > 0 ? { targetPrice } : {}),
        channels,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(manualSignals.length > 0 ? { manualSignals } : {}),
      },
      refresh,
    );
  };

  return (
    <Card
      component="form"
      onSubmit={submit}
      noValidate
      sx={{ p: { xs: 2.75, sm: 3.75 }, borderRadius: 4, borderColor: tokens.hairlineSoft, boxShadow: tokens.shadowLevel2 }}
    >
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, mb: 2.25 }}>
        <Box>
          <Typography variant="overline" color="text.secondary">
            Business idea research
          </Typography>
          <Typography variant="h4" component="h2" sx={{ mt: 0.5, fontSize: '1.55rem' }}>
            Tell us your plan
          </Typography>
        </Box>
        <Chip
          size="small"
          icon={<AutoAwesomeRoundedIcon sx={{ fontSize: 14 }} />}
          label={config.env.autoProviderId ? 'AI ready via .env' : 'Works without AI key'}
          variant="outlined"
          color={config.env.autoProviderId ? 'primary' : 'default'}
          sx={{ mt: 0.25 }}
        />
      </Stack>

      <Stack spacing={2.25}>
        <TextField
          id="idea"
          label="Business idea"
          placeholder="e.g. Sell smashed fried chicken with garlic chili oil and jumbo portions"
          multiline
          minRows={3}
          value={idea}
          inputRef={ideaRef}
          slotProps={{ htmlInput: { maxLength: 400 }, inputLabel: { shrink: true } }}
          onChange={(event) => {
            setIdea(event.target.value);
            if (error) setError(null);
          }}
          helperText={
            <Box component="span" sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <span>The more specific, the sharper the report.</span>
              <span>{idea.length}/400</span>
            </Box>
          }
        />

        <Box>
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            Try an example
          </Typography>
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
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
        </Box>

        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 1.75 }}
        >
          <TextField
            select
            label="Category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            helperText={
              <>
                Detected: <strong>{categoryLabel}</strong>
              </>
            }
          >
            <MenuItem value="auto">Auto-detect from idea</MenuItem>
            {config.categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField select label="City" value="Bandung City" helperText="More West Java cities coming soon.">
            <MenuItem value="Bandung City">Bandung City, West Java</MenuItem>
          </TextField>
        </Box>

        <Box>
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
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
                  {selected ? <CheckRoundedIcon sx={{ fontSize: 14 }} /> : <AddRoundedIcon sx={{ fontSize: 14 }} />}
                  {CHANNEL_LABELS[channel]}
                </ToggleButton>
              );
            })}
          </Stack>
        </Box>

        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 1.75 }}
        >
          <Box>
            <NumberInput label="Starting budget" value={budget} onChange={setBudget} prefix="IDR" max={100_000_000_000} />
            <Stack direction="row" spacing={0.5} useFlexGap sx={{ mt: 0.75, flexWrap: 'wrap' }}>
              {BUDGET_PRESETS.map((preset) => (
                <Chip
                  key={preset}
                  size="small"
                  label={`${preset / 1_000_000}M`}
                  variant={budget === preset ? 'filled' : 'outlined'}
                  color={budget === preset ? 'primary' : 'default'}
                  onClick={() => setBudget(preset)}
                  sx={{ height: 22, fontSize: '0.64rem' }}
                />
              ))}
            </Stack>
          </Box>
          <NumberInput
            label="Target selling price (optional)"
            value={targetPrice}
            onChange={setTargetPrice}
            prefix="IDR"
            max={100_000_000}
            placeholder="0"
            ariaLabel="Target selling price (optional)"
          />
        </Box>

        <Accordion sx={{ boxShadow: 'none' }}>
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon />}
            sx={{ minHeight: 44, px: 1.5, '& .MuiAccordionSummary-content': { my: 0.75 } }}
          >
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <LightbulbOutlinedIcon sx={{ fontSize: 17, color: 'primary.main' }} />
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                Advanced options: notes & manual signals
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 1.5, pt: 0.5 }}>
            <Stack spacing={1.75}>
              <TextField
                label="Additional notes (optional)"
                placeholder="e.g. family recipe, 50 warm leads already, planning to open next month…"
                multiline
                minRows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 800 }, inputLabel: { shrink: true } }}
              />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.25 }}>
                  Manual signals from social media or reviews{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    (max. 3)
                  </Typography>
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                  Paste a public article link or a summary of a TikTok, Instagram, or Google Maps review. Links are read only when
                  robots.txt allows; login-only content should be pasted as text.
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
                          placeholder="Or paste text / a summary (review, comment, field observation)"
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
                        sx={{ color: 'text.secondary', mt: 0.5, '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
                {manual.length < 3 ? (
                  <Button
                    size="small"
                    startIcon={<AddRoundedIcon />}
                    onClick={() => setManual((previous) => [...previous, { url: '', text: '' }])}
                    sx={{ mt: 0.75 }}
                  >
                    Add manual signal
                  </Button>
                ) : null}
              </Box>
              <FormControlLabel
                control={<Switch size="small" checked={refresh} onChange={(event) => setRefresh(event.target.checked)} />}
                label={<Typography variant="body2">Force fresh research data (skip cache)</Typography>}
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
          size="large"
          fullWidth
          endIcon={<ArrowForwardRoundedIcon />}
          startIcon={<AutoAwesomeRoundedIcon />}
          sx={{ py: 1.6 }}
        >
          Analyze idea
        </Button>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'center' }}>
          <LockOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Typography variant="caption" color="text.secondary">
            Data stays on this machine. Works without an API key.
          </Typography>
        </Stack>
      </Stack>
    </Card>
  );
}
