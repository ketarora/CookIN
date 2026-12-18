import { useState, type ChangeEvent } from 'react';
import { useApp } from '../app/store';
import { api } from '../app/api';
import Sheet from './Sheet';
import Btn from './Btn';
import Icon from './Icon';

type Props = { onClose: () => void };

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read photo'));
    reader.readAsDataURL(blob);
  });
}

/** Fridge-scan capture flow — sends real image bytes to Gemini Vision via /stock/scan. No fake detections. */
export default function ScanSheet({ onClose }: Props) {
  const { applyScan, go } = useApp();
  const [stage, setStage] = useState<'idle' | 'scanning' | 'done' | 'error'>('idle');
  const [previewUrl, setPreviewUrl] = useState('/img/veggies.jpg');
  const [statusNote, setStatusNote] = useState('Point at the shelf or upload a fridge photo');
  const [detectedCount, setDetectedCount] = useState(0);
  const [lowConfidenceCount, setLowConfidenceCount] = useState(0);
  const [lastBase64, setLastBase64] = useState<{ base64: string; mimeType: string } | null>(null);

  const scanBytes = async (base64: string, mimeType: string) => {
    setStage('scanning');
    setLastBase64({ base64, mimeType });
    setStatusNote('Sending photo to Gemini Vision…');
    try {
      const res = await api.scan(base64, mimeType);
      setDetectedCount(res.detected);
      setLowConfidenceCount(res.needsConfirmation.length);
      // Low-confidence detections come back unsaved and land in the stocklist unchecked.
      const low = res.needsConfirmation.map((item) => ({
        name: item.name,
        quantity: item.quantity ?? '1',
        category: item.category ?? 'Other',
        confidence: item.confidence,
      }));
      applyScan([
        ...res.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          category: item.category,
          confidence: item.confidence,
        })),
        ...low,
      ]);
      setStatusNote(
        res.detected === 0
          ? 'No food items were recognised in that photo — try a brighter, closer shot'
          : res.needsConfirmation.length > 0
            ? `${res.detected} items detected · ${res.needsConfirmation.length} below 55% confidence left unchecked`
            : `${res.detected} items detected via vision AI — editable in your stocklist`,
      );
      setStage('done');
    } catch (err) {
      // Never invent a scan result: say what failed and let the user retry.
      setStatusNote(err instanceof Error ? err.message : 'The scan could not be completed');
      setStage('error');
    }
  };

  const runSampleScan = async () => {
    setStage('scanning');
    setStatusNote('Reading shelf photo…');
    try {
      const res = await fetch('/img/veggies.jpg');
      if (!res.ok) throw new Error('Sample photo not found');
      const blob = await res.blob();
      const base64 = await blobToBase64(blob);
      await scanBytes(base64, 'image/jpeg');
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Could not load the sample photo');
      setStage('error');
    }
  };

  const onFilePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    const base64 = await blobToBase64(file);
    const mime = file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg';
    await scanBytes(base64, mime);
  };

  return (
    <Sheet
      title="Scan your fridge"
      onClose={onClose}
      footer={
        stage === 'done' ? (
          <Btn
            block
            onClick={() => {
              onClose();
              go('stocklist');
            }}
          >
            Review {detectedCount} items in stocklist
          </Btn>
        ) : (
          <div className="scan__actions">
            {stage === 'error' ? (
              <p className="form-error" role="alert">
                {statusNote}
              </p>
            ) : null}
            <Btn
              block
              onClick={() => (lastBase64 ? void scanBytes(lastBase64.base64, lastBase64.mimeType) : void runSampleScan())}
              disabled={stage === 'scanning'}
              icon="camera"
            >
              {stage === 'scanning' ? 'Reading ingredients…' : stage === 'error' ? 'Try again' : 'Scan sample shelf with AI'}
            </Btn>
            <label className="scan__upload">
              <Icon name="plus" size={14} />
              <span>Upload your own fridge photo</span>
              <input type="file" accept="image/*" hidden onChange={(e) => void onFilePick(e)} />
            </label>
          </div>
        )
      }
    >
      <div className={`scan ${stage !== 'idle' ? 'is-live' : ''}`.trim()}>
        <div className="scan__frame" aria-hidden="true">
          <span className="scan__corner scan__corner--tl" />
          <span className="scan__corner scan__corner--tr" />
          <span className="scan__corner scan__corner--bl" />
          <span className="scan__corner scan__corner--br" />
          {stage === 'scanning' ? <span className="scan__sweep" /> : null}
          <img className="scan__img" src={previewUrl} alt="" />
        </div>
        <div className="scan__status">
          <Icon name={stage === 'done' ? 'check' : 'scan'} size={15} />
          <span>{statusNote}</span>
        </div>
      </div>

      <p className="small scan__note">
        {lowConfidenceCount > 0
          ? 'Items under 55% confidence are not saved — they appear unchecked in your stocklist for you to confirm.'
          : 'Photos are sent to the vision model for this scan only and are never stored. You can edit items by hand.'}
      </p>
    </Sheet>
  );
}
