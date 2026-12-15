// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

/** Comme les écrans : le parent ferme la fenêtre lui-même après la confirmation. */
function Harness({ onConfirm }: { onConfirm: (reason: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Ouvrir
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Annuler le paiement"
        message="Le paiement sera retiré."
        confirmLabel="Confirmer"
        requireReason
        onConfirm={(reason) => {
          onConfirm(reason);
          setOpen(false);
        }}
      />
    </>
  );
}

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Ouvrir' }));
  return screen.findByRole('dialog', { name: 'Annuler le paiement' });
}

describe('ConfirmDialog', () => {
  it('« Annuler » puis réouverture : le motif saisi a disparu', async () => {
    const user = userEvent.setup();
    render(<Harness onConfirm={vi.fn()} />);

    let dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText('Motif'), 'Doublon');
    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    dialog = await openDialog(user);
    expect(within(dialog).getByLabelText('Motif')).toHaveValue('');
  });

  it('confirmé puis fermé par le parent : motif vide et bouton disponible à la réouverture', async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<Harness onConfirm={onConfirm} />);

    let dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText('Motif'), 'Doublon');
    await user.click(within(dialog).getByRole('button', { name: 'Confirmer' }));
    expect(onConfirm).toHaveBeenCalledWith('Doublon');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    dialog = await openDialog(user);
    expect(within(dialog).getByLabelText('Motif')).toHaveValue('');
    expect(within(dialog).getByRole('button', { name: 'Confirmer' })).toBeEnabled();
  });
});
