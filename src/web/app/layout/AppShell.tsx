import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import { AppBar, Badge, Box, Button, IconButton, Stack, Toolbar, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { printHideSx, tokens } from '~/web/app/theme';
import { navigate, useRoute } from '~/web/app/router';
import { PageContainer } from '~/web/components/ui/PageContainer';
import { useConfigQuery } from '~/web/features/config/queries';
import { useReportsQuery } from '~/web/features/reports/queries';
import { useAnalysisSessionStore } from '~/web/features/analysis/sessionStore';
import { computeAiModeInfo } from '~/web/features/settings/mode';
import { useSettingsStore } from '~/web/features/settings/store';

const NAV_ITEMS = [
  { key: 'home', label: 'New analysis', path: '/' },
  { key: 'history', label: 'History', path: '/history' },
  { key: 'sources', label: 'Sources', path: '/sources' },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute();
  const config = useConfigQuery().data!;
  const settings = useSettingsStore((state) => state.settings);
  const setDrawerOpen = useSettingsStore((state) => state.setDrawerOpen);
  const reports = useReportsQuery().data ?? [];
  const modeInfo = computeAiModeInfo(config, settings);
  const pill = modeInfo.pill;
  const dotColor = pill.mode === 'ai' ? tokens.primary : pill.mode === 'local' ? tokens.muted : tokens.ink;

  const go = (path: string, key: string) => {
    if (key === 'home' && (route.name === 'report' || route.name === 'history')) {
      useAnalysisSessionStore.getState().clearBrief();
    }
    navigate(path);
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <AppBar
        position="sticky"
        sx={{
          bgcolor: 'background.default',
          color: 'text.primary',
          backgroundImage: 'none',
          borderBottom: `1px solid ${tokens.ruleHeader}`,
          boxShadow: 'none',
          ...printHideSx,
        }}
      >
        <PageContainer>
          <Toolbar disableGutters sx={{ minHeight: { xs: 60, md: 74 }, gap: 2 }}>
            <Button
              onClick={() => go('/', 'home')}
              disableRipple
              sx={{
                p: 0,
                minHeight: 0,
                borderRadius: 1.5,
                color: 'inherit',
                textAlign: 'left',
                textTransform: 'none',
                '&:hover': { bgcolor: 'transparent' },
              }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'primary.main',
                  color: '#fff',
                  mr: 1.25,
                  flex: 'none',
                }}
              >
                <ExploreOutlinedIcon sx={{ fontSize: 21 }} />
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1 }}>
                <Box
                  component="span"
                  sx={{
                    fontFamily: "'Figtree Variable', Figtree, sans-serif",
                    fontWeight: 900,
                    fontSize: 22,
                    letterSpacing: '-0.03em',
                    color: 'text.primary',
                  }}
                >
                  Pasar
                  <Box component="span" sx={{ color: 'primary.main' }}>
                    Pilot
                  </Box>
                </Box>
                <Box
                  component="span"
                  sx={{
                    display: { xs: 'none', sm: 'block' },
                    fontFamily: "'Figtree Variable', Figtree, sans-serif",
                    fontSize: 8.5,
                    fontWeight: 800,
                    letterSpacing: '0.13em',
                    textTransform: 'uppercase',
                    color: 'text.secondary',
                    mt: 0.5,
                  }}
                >
                  Market research copilot
                </Box>
              </Box>
            </Button>

            <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', ml: 3 }}>
              {NAV_ITEMS.map((item) => {
                const active = route.name === item.key;
                return (
                  <Button
                    key={item.key}
                    size="small"
                    onClick={() => go(item.path, item.key)}
                    sx={{
                      color: active ? 'primary.main' : 'text.primary',
                      bgcolor: 'transparent',
                      px: 1.5,
                      minHeight: 36,
                      fontSize: 13,
                      borderBottom: '2px solid',
                      borderColor: active ? 'primary.main' : 'transparent',
                      borderRadius: 0,
                      '&:hover': { bgcolor: 'transparent', color: 'primary.main' },
                    }}
                  >
                    {item.label}
                    {item.key === 'history' && reports.length > 0 ? (
                      <Badge
                        badgeContent={reports.length}
                        sx={{
                          ml: 1,
                          '& .MuiBadge-badge': {
                            bgcolor: 'primary.main',
                            color: '#fff',
                            fontWeight: 800,
                            position: 'static',
                            transform: 'none',
                            minWidth: 18,
                            height: 18,
                            fontSize: 10,
                          },
                        }}
                      />
                    ) : null}
                  </Button>
                );
              })}
            </Stack>

            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Tooltip title={pill.title}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setDrawerOpen(true)}
                  sx={{
                    minHeight: 36,
                    px: { xs: 1, sm: 1.5 },
                    maxWidth: { xs: 44, sm: 220 },
                    color: 'text.primary',
                    borderColor: tokens.hairline,
                  }}
                >
                  <Box
                    sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: dotColor, mr: { xs: 0, sm: 0.8 }, flex: 'none' }}
                  />
                  <Box
                    component="span"
                    sx={{
                      display: { xs: 'none', sm: 'inline-flex' },
                      alignItems: 'center',
                      gap: 0.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontSize: 11,
                    }}
                  >
                    {pill.mode === 'ai' ? (
                      <AutoAwesomeRoundedIcon sx={{ fontSize: 13 }} />
                    ) : (
                      <SmartToyOutlinedIcon sx={{ fontSize: 13 }} />
                    )}
                    {pill.label}
                  </Box>
                  {pill.mode === 'ai' ? null : (
                    <SmartToyOutlinedIcon sx={{ display: { xs: 'block', sm: 'none' }, fontSize: 15 }} />
                  )}
                </Button>
              </Tooltip>
              <Tooltip title="AI settings">
                <IconButton
                  onClick={() => setDrawerOpen(true)}
                  aria-label="AI settings"
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 1,
                    border: `1px solid ${tokens.hairline}`,
                    color: 'primary.main',
                    '&:hover': { bgcolor: 'primary.light' },
                  }}
                >
                  <SettingsOutlinedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </Box>
          </Toolbar>

          <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'flex', md: 'none' }, pb: 1, mx: -1, overflowX: 'auto' }}>
            {NAV_ITEMS.map((item) => {
              const active = route.name === item.key;
              return (
                <Button
                  key={item.key}
                  size="small"
                  onClick={() => go(item.path, item.key)}
                  sx={{
                    flex: '1 0 auto',
                    minHeight: 34,
                    px: 1.25,
                    fontSize: 11,
                    color: active ? 'primary.main' : 'text.primary',
                    bgcolor: active ? 'primary.light' : 'transparent',
                    '&:hover': { bgcolor: 'surfaceSoft' },
                  }}
                >
                  {item.label}
                  {item.key === 'history' && reports.length > 0 ? ` (${reports.length})` : ''}
                </Button>
              );
            })}
          </Stack>
        </PageContainer>
      </AppBar>

      <Box component="main" sx={{ flex: 1 }}>
        {children}
      </Box>

      <Box
        component="footer"
        sx={{ bgcolor: tokens.surfaceFooter, color: '#fff', pt: { xs: 10, md: 14 }, pb: 4, ...printHideSx }}
      >
        <PageContainer>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'minmax(0,1.2fr) minmax(0,0.8fr)' },
              gap: 4,
              alignItems: 'start',
              pb: 4,
              borderBottom: `1px solid ${tokens.ruleFooter}`,
            }}
          >
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.25 }}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: 1,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'primary.main',
                    color: '#fff',
                  }}
                >
                  <ExploreOutlinedIcon sx={{ fontSize: 19 }} />
                </Box>
                <Typography
                  sx={{
                    fontFamily: "'Figtree Variable', Figtree, sans-serif",
                    fontWeight: 900,
                    fontSize: 22,
                    letterSpacing: '-0.02em',
                    color: '#fff',
                  }}
                >
                  Pasar
                  <Box component="span" sx={{ color: tokens.primary }}>
                    Pilot
                  </Box>
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: tokens.footerMuted, maxWidth: 460 }}>
                Business research for local founders in Bandung. Free public data, any AI provider, and a deterministic calculator
                — stored locally on this machine.
              </Typography>
            </Box>
            <Box>
              <Typography variant="overline" sx={{ color: tokens.primary, display: 'block', mb: 1.25 }}>
                Explore
              </Typography>
              <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {NAV_ITEMS.map((item) => (
                  <Button
                    key={item.key}
                    size="small"
                    onClick={() => go(item.path, item.key)}
                    sx={{
                      p: 0,
                      minHeight: 0,
                      color: '#fff',
                      fontSize: 12,
                      '&:hover': { bgcolor: 'transparent', color: tokens.primary },
                    }}
                  >
                    {item.label}
                  </Button>
                ))}
              </Stack>
            </Box>
          </Box>
          <Typography variant="caption" sx={{ display: 'block', color: tokens.footerMuted, mt: 2.5, maxWidth: 720 }}>
            Cost, price, and demand estimates are planning assumptions that need field validation — not financial advice or a
            profit guarantee.
          </Typography>
        </PageContainer>
      </Box>
    </Box>
  );
}
