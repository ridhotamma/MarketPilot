import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import {
  Button,
  Card,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { CostItem, CostModelInput, EconomicsResult } from '~/shared/types';
import { formatAmount, formatPercent } from '~/shared/format';
import { NumberInput } from '~/web/components/ui/NumberInput';
import { Strong } from '~/web/components/ui/Strong';

const UNIT_OPTIONS = ['g', 'kg', 'oz', 'lb', 'ml', 'l', 'unit', 'pcs', 'serving', 'set', 'sheet', 'pack'];

const compactCellSx = {
  '& .MuiInputBase-input': {
    fontSize: '0.8rem',
    paddingTop: '7px',
    paddingBottom: '7px',
    paddingLeft: '8px',
    paddingRight: '8px',
  },
  '& .MuiInputAdornment-root': { marginLeft: 0 },
  '& .MuiInputAdornment-root .MuiTypography-root': { fontSize: '0.62rem', fontWeight: 700 },
};

interface CostItemTableProps {
  costModelInput: CostModelInput;
  costModelResult: EconomicsResult;
  onChange: (next: CostModelInput) => void;
}

export function CostItemTable({ costModelInput, costModelResult, onChange }: CostItemTableProps) {
  const breakdownById = new Map(costModelResult.costBreakdown.map((item) => [item.id, item]));
  const updateItem = (id: string, patch: Partial<CostItem>) =>
    onChange({
      ...costModelInput,
      costItems: costModelInput.costItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  const addItem = () =>
    onChange({
      ...costModelInput,
      costItems: [
        ...costModelInput.costItems,
        {
          id: `cost-item-new-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: 'New cost item',
          qtyPerUnit: 1,
          unit: 'unit',
          packPrice: 5,
          packSize: 1,
          packUnit: 'unit',
        },
      ],
    });
  const removeItem = (id: string) =>
    onChange({ ...costModelInput, costItems: costModelInput.costItems.filter((item) => item.id !== id) });

  return (
    <>
      <Card sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.4 }}>
          <Inventory2OutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
          <Typography variant="h6">Cost items per unit</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Enter the quantity used for <Strong>one unit sold</Strong> and the pack price/size when buying. Units convert
          automatically (g/kg/oz/lb, ml/l, and count units such as unit/piece/serving/sheet/pack).
        </Typography>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          <Table size="small" sx={{ minWidth: 860, tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell>Cost item</TableCell>
                <TableCell sx={{ width: 86 }}>Qty / unit</TableCell>
                <TableCell sx={{ width: 108 }}>Unit</TableCell>
                <TableCell sx={{ width: 146 }}>Pack price</TableCell>
                <TableCell sx={{ width: 78 }}>Pack size</TableCell>
                <TableCell sx={{ width: 88 }}>Pack unit</TableCell>
                <TableCell align="right" sx={{ width: 118 }}>
                  Cost / unit
                </TableCell>
                <TableCell sx={{ width: 40 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {costModelInput.costItems.map((item) => {
                const breakdown = breakdownById.get(item.id);
                return (
                  <TableRow key={item.id} sx={breakdown?.warning ? { bgcolor: 'warning.light' } : undefined}>
                    <TableCell>
                      <TextField
                        fullWidth
                        sx={compactCellSx}
                        value={item.name}
                        onChange={(event) => updateItem(item.id, { name: event.target.value })}
                        slotProps={{ htmlInput: { 'aria-label': 'Cost item name' } }}
                      />
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={item.qtyPerUnit}
                        decimals
                        onChange={(value) => updateItem(item.id, { qtyPerUnit: value })}
                        ariaLabel={`${item.name} quantity per unit`}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        select
                        fullWidth
                        sx={compactCellSx}
                        value={item.unit}
                        onChange={(event) => updateItem(item.id, { unit: event.target.value })}
                        slotProps={{ select: { MenuProps: { disableScrollLock: true } } }}
                      >
                        {[...new Set([item.unit, ...UNIT_OPTIONS].filter(Boolean))].map((unit) => (
                          <MenuItem key={unit} value={unit}>
                            {unit}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={item.packPrice}
                        onChange={(value) => updateItem(item.id, { packPrice: value })}
                        ariaLabel={`${item.name} pack price`}
                      />
                    </TableCell>
                    <TableCell>
                      <NumberInput
                        sx={compactCellSx}
                        value={item.packSize}
                        decimals
                        min={0.0001}
                        onChange={(value) => updateItem(item.id, { packSize: value })}
                        ariaLabel={`${item.name} pack size`}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        select
                        fullWidth
                        sx={compactCellSx}
                        value={item.packUnit}
                        onChange={(event) => updateItem(item.id, { packUnit: event.target.value })}
                        slotProps={{ select: { MenuProps: { disableScrollLock: true } } }}
                      >
                        {[...new Set([item.packUnit, ...UNIT_OPTIONS].filter(Boolean))].map((unit) => (
                          <MenuItem key={unit} value={unit}>
                            {unit}
                          </MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontWeight: 750, minWidth: 110 }}>
                      {formatAmount(breakdown?.costPerUnit ?? 0)}
                      {breakdown?.warning ? (
                        <Tooltip title={breakdown.warning}>
                          <WarningAmberRoundedIcon sx={{ fontSize: 15, color: 'warning.main', ml: 0.4, verticalAlign: '-2px' }} />
                        </Tooltip>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => removeItem(item.id)}
                        sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                      >
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
              {costModelInput.costItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No cost items yet. Click “Add cost item” to start calculating.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
            <TableFooter>
              <TableRow sx={{ '& td': { bgcolor: 'background.default', borderBottom: 'none', fontWeight: 600 } }}>
                <TableCell colSpan={6}>
                  Total cost items / unit{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    (
                    {formatPercent(
                      costModelResult.sellingPrice > 0
                        ? (costModelResult.variableCostPerUnit / costModelResult.sellingPrice) * 100
                        : 0,
                    )}{' '}
                    of selling price)
                  </Typography>
                </TableCell>
                <TableCell align="right" sx={{ color: 'primary.main' }}>
                  {formatAmount(costModelResult.variableCostPerUnit)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.25 }}>
          <Button size="small" variant="outlined" startIcon={<AddRoundedIcon />} onClick={addItem}>
            Add cost item
          </Button>
          <Typography variant="caption" color="text.secondary">
            Mismatched units (e.g. g vs ml) show a warning icon on the row.
          </Typography>
        </Stack>
      </Card>
    </>
  );
}
