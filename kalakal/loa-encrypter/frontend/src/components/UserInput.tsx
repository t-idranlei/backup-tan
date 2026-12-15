import React, { useState, useRef, useEffect } from 'react';
import EncryptPDF from '../hooks/EncryptPDF';

interface UserInputProps {
  pdfFile: ArrayBuffer,
  fourDigits: string,
  currentFilename: string
  memberDigits: number,
  inputFilename: string,
  isMaxicareNumber: boolean,
  isOpen: boolean,
  onClose: () => void,
};

const filenameString = (fourDigits: number): string => {
  return `LOA_${fourDigits}`
}

export default function UserInput({ isOpen, onClose, pdfFile, currentFilename, inputFilename, fourDigits, memberDigits, isMaxicareNumber}: UserInputProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isSubmitDisabled, setIsSubmitDisabled] = useState<boolean>(true);
  const [memberDigitsConfirm, setMemberDigitsConfirm] = useState<string>('');
  const [memberBirthdateState, setMemberBirthdate] = useState<string>('');
  const [fourDigitState, setFourDigitState] = useState<string>(String(fourDigits));
  const [filename, setFilename] = useState<string>(inputFilename);

  const resetInputFields = () => {
    setMemberBirthdate('');
    setMemberDigitsConfirm('');
    setIsSubmitDisabled(true);
  }

  useEffect( () => {
    const dialog = dialogRef.current;
    if (!dialog) { return };

    if (isOpen) {
      dialog.showModal();
    } else {
      dialog.close();
    }

  }, [isOpen])
  
  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const [year, month, day] = memberBirthdateState.split("-"); // Default format is ISO's YYYY-MM-DD
    const cleanBirthdateString = `${month}${day}${year}`; // Hardcoded refactor to our MM-DD-YYYY but without the dashes.
    const password = `${cleanBirthdateString}${fourDigitState}`

    try {
      EncryptPDF(pdfFile, filename, password);
    } catch (error) {
      console.error("Error: ", error);
    }

    resetInputFields();
    onClose();
  };

  const handleDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setMemberBirthdate(event.target.value);
  };

  const handleMemberDigitsConfirmInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const memberDigitsConfirmationInput = Number(event.target.value);
    setMemberDigitsConfirm(event.target.value);

    if (memberDigitsConfirmationInput == memberDigits) {
      setIsSubmitDisabled(false);
    } else {
      setIsSubmitDisabled(true);  
    }
  };

  const handleFourDigitsChangeInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fourDigitsInput = event.target.value;

    const cleanedInput = fourDigitsInput.replace(/\D/g, '')

    if (cleanedInput.length <= 4) {
      setFourDigitState(cleanedInput);
      setFilename(filenameString(Number(cleanedInput)));
    }
  }

  if (!isOpen) { return null };
  
  return (
    <>
      <dialog 
        ref={dialogRef}
        closedby='none' // Required to prevent user from pressing escape to close the dialog ungracefully.
        style={{ 
          padding: '2rem', 
          fontFamily: 'sans-serif',
          minWidth:'420px'
        }}
      >
          <form 
            id="userInputForm" 
            onSubmit={handleSubmit}
            style={{    
              display: 'flex',
              flexDirection: 'column',
              rowGap:'0.25rem',
              justifyContent: 'flex-start',
            }}
          >
            <span style={{marginBottom: '0.5rem'}}>
              {currentFilename}
            </span>
            <label>
              New Filename :
              <input id="filenameInput" name="filename" type="text" value={filename} readOnly required />
            </label>
            <label>
              Member Card's Last 4-Digits :
              <br />
              <input 
                id="lastFourDigitsInput" 
                name="lastFourDigits"  
                type="text"
                pattern="[0-9]*"
                autoComplete='off'
                value={fourDigitState} 
                onChange={handleFourDigitsChangeInput} 
                readOnly={isMaxicareNumber} // If the digits starts with 1168 (or Maxicare ID), then lock this. 
                required 
              />
            </label>
            <label>
              Member's Birthdate :
              <input id="memberBirthdateInput" name="memberBirthdate" type="date" value={memberBirthdateState} onChange={handleDateChange} required />
            </label>
            <label>
              {isMaxicareNumber ? `Member's 16-Digits Card No. :` : `Member's 12-Digits Policy No. :`}
              <input id="memberDigits" name="memberDigits" type="number" value={memberDigitsConfirm} onChange={handleMemberDigitsConfirmInput} required/>
            </label>
            <div
              style={{
                marginTop: '1rem',
                display:'flex',
                flexDirection:'row',
                justifyContent:'center',
                gap: '1rem',
              }}
            >
              <button
                type="button"
                style={{
                  boxSizing: 'border-box',
                  borderRadius: '12px',
                  color: 'white',
                  height:'32px',
                  padding:'4px 16px',
                  backgroundColor: '#AA0041',
                  cursor:'pointer'
                }}
                onClick={() => { 
                  const isConfirmed: boolean = window.confirm(`Are you sure you want to skip ${currentFilename}`);

                  if (isConfirmed) {
                    console.log(`${currentFilename} skipped by user.`);
                    resetInputFields();
                    onClose();
                  }
                }}
              >
                Skip File
              </button>
              <button
                type="submit"
                disabled={isSubmitDisabled}
                style={{
                  boxSizing: 'border-box',
                  borderRadius: '12px',
                  color: isSubmitDisabled ? 'lightgrey' : 'white',
                  height:'32px',
                  padding:'4px 16px',
                  cursor: isSubmitDisabled ? 'not-allowed' : 'pointer',
                  backgroundColor: isSubmitDisabled ? 'grey': '#00895D',
                }}
              >
                Submit
              </button>
            </div>
          </form>
      </dialog>
    </>
  );
}