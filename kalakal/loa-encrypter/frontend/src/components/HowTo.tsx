import { useRef, useEffect } from 'react';

interface HowToProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function HowTo({isOpen, onClose} : HowToProps) {
  const dialogRef = useRef<HTMLDialogElement | null> (null);
  const protectionStringFormat: string = "MMDDYYYY4DIGIT" // ! CHANGE THIS IF THE FORMAT IS CHANGED!!!

  useEffect(function handleDialog() {
    const dialog = dialogRef.current;
    if (!dialog) { return; }

    const handleCancel = (event: Event) => {
      event.preventDefault();
      onClose();
    }

    dialog.addEventListener('cancel', handleCancel);

    if (!dialog) { return; }

    if (isOpen) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  }, [isOpen, onClose]);

  if (!isOpen) { return; }

  return (
    <div 
      style={{
        display: 'flex',
        border: '0.25px solid grey',
        flexDirection: 'column',
        alignContent: 'center',
        rowGap: '0.25rem',
        minWidth: '480px',
        marginTop: '0.75rem',
      }}
    >
      <div>
        Usage Instructions:
        <ol style={{ textAlign:'left', margin: '0px',}}>
          <li> Upload single (or multiple) valid PDF file/s </li>
          <li> 
            Enter requested information & submit 
          </li>
          <li> Processed file will be in Downloads folder </li>
        </ol>
        <span style={{display: 'inline-block', fontSize: '0.85rem', lineHeight: '1rem', marginTop: '0.75rem'}}>
          Confirmatory Digits per LOA Type: <br/>
          <ul style={{ textAlign:'left', margin: '0px', listStyleType: 'square'}}>
            <li> Out-patient: 16-digit Identification No. </li>
            <li> Laboratory & Procedures: 12-digit Maxicare No. </li>
          </ul>
        </span> <br />
        <span style={{fontSize: '0.85rem'}}>
          Reference to open processed file: {protectionStringFormat}
        </span>
      </div>
    </div>
  )
}