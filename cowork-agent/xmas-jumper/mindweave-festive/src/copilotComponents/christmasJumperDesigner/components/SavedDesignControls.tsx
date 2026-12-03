import * as React from 'react';
import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select,
  makeStyles, tokens
} from '@fluentui/react-components';
import type { IDesignService } from '../services/DesignService';
import { designName, type ISavedDesigns, type SavedDesign } from '../services/SavedDesigns';

const useStyles = makeStyles({
  actions: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  hint: { margin: 0, fontSize: '12px', lineHeight: '1.5', color: tokens.colorNeutralForeground3 },
  error: { margin: 0, fontSize: '13px', color: tokens.colorPaletteRedForeground1 }
});

export function SavedDesignControls(props: {
  service: IDesignService;
  savedDesigns: ISavedDesigns;
  preview?: boolean;
  loadingImage: boolean;
  onLoaded: () => void;
}): React.ReactElement {
  const styles = useStyles();
  const [name, setName] = React.useState('');
  const [items, setItems] = React.useState<SavedDesign[]>([]);
  const [selected, setSelected] = React.useState('');
  const [listed, setListed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');
  const [confirmLoad, setConfirmLoad] = React.useState(false);
  const active = React.useRef(true);
  const working = React.useRef(false);
  React.useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const finish = (): void => {
    working.current = false;
    if (active.current) setBusy(false);
  };

  const run = async (action: () => Promise<void>): Promise<void> => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try { await action(); } catch (failure) {
      if (active.current) setError(failure instanceof Error ? failure.message : 'The design could not be saved or loaded.');
    } finally {
      finish();
    }
  };

  const save = async (): Promise<void> => run(async () => {
    const saved = await props.savedDesigns.save(designName(name), props.service.getSnapshot());
    if (!active.current) return;
    setItems(previous => [saved, ...previous]);
    setSelected(saved.id);
    setMessage(props.preview ? 'Design saved in this preview session only.' : 'Design and uploaded artwork saved to your OneDrive.');
  });

  const refresh = async (): Promise<void> => run(async () => {
    const saved = await props.savedDesigns.list();
    if (!active.current) return;
    setItems(saved);
    setListed(true);
    setSelected(previous => saved.some(item => item.id === previous) ? previous : saved[0]?.id || '');
    setMessage(saved.length ? `${saved.length} saved design${saved.length === 1 ? '' : 's'} available.` : 'No saved jumper designs yet.');
  });

  const load = async (): Promise<void> => {
    setConfirmLoad(false);
    await run(async () => {
      const before = props.service.getSnapshot();
      const design = await props.savedDesigns.load(selected);
      if (!active.current) return;
      if (props.service.getSnapshot() !== before) throw new Error('Your draft changed while loading. Try loading again when you have finished editing.');
      props.service.restore(design);
      setName(items.find(item => item.id === selected)?.name || '');
      props.onLoaded();
      setMessage('Saved design loaded, including any uploaded artwork.');
    });
  };

  return <>
    <p className={styles.hint}>{props.preview
      ? 'Preview only: saves are held in memory until this page is closed or refreshed. No OneDrive connection.'
      : 'Save named designs to your OneDrive app folder. Each save creates a new copy, including your uploaded image. Nothing is saved automatically.'}</p>
    <Field label="Design name" hint="Up to 60 characters">
      <Input value={name} maxLength={60} disabled={busy} onChange={(_, data) => setName(data.value)} />
    </Field>
    <div className={styles.actions}>
      <Button disabled={busy || props.loadingImage || !name.trim()} onClick={() => { save().catch(() => undefined); }}>Save new design</Button>
      <Button disabled={busy} onClick={() => { refresh().catch(() => undefined); }}>Refresh saved designs</Button>
    </div>
    <Field label="Saved designs" hint={!listed ? 'Refresh to find designs saved from other sessions or devices.' : undefined}>
      <Select disabled={busy || !items.length} value={selected} onChange={(_, data) => setSelected(data.value)}>
        {!items.length && <option value="">No designs listed</option>}
        {items.map(item => <option key={item.id} value={item.id}>{item.name}{item.modified ? ` — ${new Date(item.modified).toLocaleString()}` : ''}</option>)}
      </Select>
    </Field>
    <div className={styles.actions}>
      <Button disabled={busy || props.loadingImage || !selected} onClick={() => setConfirmLoad(true)}>Load saved design</Button>
    </div>
    {busy && <p className={styles.hint} role="status">Working on your saved designs…</p>}
    {message && <p className={styles.hint} role="status">{message}</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    <Dialog open={confirmLoad} onOpenChange={(_, data) => setConfirmLoad(data.open)}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Replace your current design?</DialogTitle>
          <DialogContent>Loading replaces your current jumper settings and uploaded image. Save your current design first if you want to keep it.</DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmLoad(false)}>Cancel</Button>
            <Button appearance="primary" onClick={() => { load().catch(() => undefined); }}>Load and replace</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  </>;
}
