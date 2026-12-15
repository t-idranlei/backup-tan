import React, {useState, useRef, useEffect, useCallback} from 'react';
import UserInput from './UserInput';
import { ExtractorAPI, TrackUser } from '../hooks/Backend';
import HowTo from './HowTo'

/**
 * TODO: Implement render on drag-n-drop box of list of currently-uploaded files.
 * TODO: Change size of drag-n-drop box, and the submit button.
 */

export default function FileUpload() {
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileUploadRef = useRef<HTMLInputElement>(null);

  const [currentFileIndex, setCurrentFileIndex] = useState<number>(-1);
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [fileArrayBuffer, setFileArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [memberDigits, setMemberDigits] = useState<number>(-1);
  const [fullMemberDigits, setFullMemberDigits] = useState<number>(-1);
  const [currentFilename, setCurrentFilename] = useState<string>('');

  const [isDropBoxHidden, setIsDropBoxHidden] = useState<boolean>(false);
  const [isDigitsMaxicareNumber, setIsDigitsMaxicareNumber] = useState<boolean>(false);

  const checkFileList = (fileList: FileList | null) => {
    if (!fileList) {
      setIsDropBoxHidden(false);
      setIsSubmitDisabled(true);
    }
    if (fileList && fileList.length > 0) {
      const filesArray = Array.from(fileList);

      setUploadedFiles(filesArray);
      setIsDropBoxHidden(true);
      setIsSubmitDisabled(false);
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    checkFileList(event.target.files);
  };

  const handleClick = () => {
    fileUploadRef.current?.click();
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }

  const handleFileDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    checkFileList(event.dataTransfer.files);

    event.dataTransfer.clearData();
  };

  const handleFileRemove = (indexToRemove: number) => {
    // TODO: Manual test for edge-cases and proper functionality.
    setUploadedFiles((previousFiles) => { 
      const returnData = previousFiles.filter((_, index) => index !== indexToRemove);

      if (returnData.length <= 0) {
        if (fileUploadRef.current) { fileUploadRef.current.value = ''; }
        
        setIsSubmitDisabled(true);
        setIsDropBoxHidden(false);
      }

      return returnData;
    });
  };

  async function ArrayBufferConverter(file: File) {
    const buffer: ArrayBuffer = await file.arrayBuffer();
    setFileArrayBuffer(buffer)
  };

  const handleSubmit = async (fileArray: File[]) => {
    if (fileArray.length < 1) {
      // No need to inform user beautifully, this is only for those edge-cases where the submit button's disable-on-empty fails.
      alert("ERROR: Somehow, the disable-when-empty function failed.\n");
      return null;
    }
    setCurrentFileIndex(0); // See useEffect() block below.
  }

  const handleDialogClose = useCallback(() => {
    setIsDialogOpen(false);
    // Handles incrementing of file-array index.

    setCurrentFileIndex( (previousIndex) => {
      const nextIndex = previousIndex + 1;

      setUploadedFiles( (currentFiles) => {
        if (nextIndex >= currentFiles.length) { // * Clears and restores initial states.
          if (fileUploadRef.current) { fileUploadRef.current.value = ''; }
          setTimeout(() => setCurrentFileIndex(-1), 0);

          setIsSubmitDisabled(true);
          setIsDropBoxHidden(false);
          return [];
        }

        return currentFiles;
      })
    
      return nextIndex;
    });
  }, []);

  /**
   * (Suggested by Gemini, since we don't have SDE industry veterans here: Index-Queue Pattern)
   * Return data should be the member's ID (preferably last four digits only).
   * Expected variables and lines:
   * const lastFourDigits = function to trim to just the last four
   * setMemberDigits(lastFourDigits)
   */
  useEffect(function processFileArrayWhenIndexChange() {
    if (currentFileIndex < 0 || currentFileIndex >= uploadedFiles.length) { 
      return; 
    }
    
    const processCurrentFile = async () => {
      console.log(`Processing uploadedFiles[${currentFileIndex}]`);
      setIsSubmitDisabled(true);

      const currentItem = uploadedFiles[currentFileIndex];
      const {accountNumber, lastFourDigits} = await ExtractorAPI(currentItem) ?? {};

      if (!accountNumber || !lastFourDigits) { // Less than zero means backend got an error.
        // TODO: Implement a toast notification to inform user.
        alert("ERROR: " + currentItem.name + " cannot be processed!" + "\nSkipping this file.")
        handleDialogClose(); // Force an increment, or termination of the process.
        return;
      }

      const firstFourDigits: string = accountNumber.toString().substring(0, 4);
      const maxicareFirstFour: string = '1168';

      if ((firstFourDigits == maxicareFirstFour) && !isDigitsMaxicareNumber) {
        setIsDigitsMaxicareNumber(true);
      } else if ((firstFourDigits != maxicareFirstFour) && isDigitsMaxicareNumber){
        setIsDigitsMaxicareNumber(false);
      }
      
      ArrayBufferConverter(currentItem);
      setCurrentFilename(currentItem.name);
      setMemberDigits(lastFourDigits);
      setFullMemberDigits(accountNumber);
      setIsDialogOpen(true);
    }

    processCurrentFile();
  }, [currentFileIndex, handleDialogClose, uploadedFiles, isDigitsMaxicareNumber]); // Executes whenever these two are changed by setState.

  useEffect(function userAlerts() {
    TrackUser();
    alert(
      "URGENT: If your browser blocks any downloaded file from this app, " + 
      "please click 'Keep' or 'Keep Anyway' to proceed.\n" +
      "All files from this internal application are safe."
    );
  }, []);

  return (
    <>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleFileDrop}
        onClick={handleClick}
        style={{
          border: `none`,
          borderRadius: "24px",
          padding: "40px 20px",
          textAlign: "center",  
          cursor: "pointer",
          width: '480px',
          height: '64px',
          backgroundColor: isDragging ? "#6600CC" : "#8855CC",
          transition: "all 0.2s ease-in-out",
          display: isDropBoxHidden ? "none" : "",
        }}
      >
        <input
          id="fileInputElement"
          type="file"
          accept=".pdf"
          style={{ display: "none" }}
          multiple
          ref={fileUploadRef}
          onChange={handleFileChange}
        />

        { 
          isDragging ? (
            <span style={{color: '#ffff'}}> Drop .PDF files here! </span> 
          ) : ( 
            <span style={{color: '#ffff'}}> Drag & drop .PDF files here<br/>(Click to open file picker) </span>
          )
        }
      </div>
      <div
        style={{
          display: isDropBoxHidden ? 'flex' : 'none',
          flexDirection: 'column',
          alignContent: 'flex-start',
          width: '480px',
          minHeight: '64px',
        }}
      >
        <ul
          style={{
            padding: '16px',
            border: '2px solid grey',
            borderRadius: '12px',
          }}
        >
          <p style={{ textAlign: 'left' }}> Files to Process: </p>
          { (uploadedFiles.length > 0 && uploadedFiles) ? 
          uploadedFiles.map( (file, index) => (
            <li
              key={`${file.name}+${index}`}
              style={{
                display: 'flex',
                justifyContent: 'left',
                alignItems:'center',
              }}
            >
              <button
                type='button'
                onClick={() => handleFileRemove(index)}
                style={{
                  color: 'white',
                  backgroundColor: '#AA0041',
                  borderRadius: '50%',
                  width:'19px',
                  height:'19px',
                  marginRight: '6px',
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
              <span> {file.name} </span>
            </li>
          ))
          : null }
        </ul>
      </div>
      <button
        type="button"
        onClick={() => handleSubmit(uploadedFiles)}
        disabled={isSubmitDisabled}
        style={{
          color: isSubmitDisabled ? 'lightgrey' : 'white',
          marginTop: '4px',
          fontSize: '14px',
          boxSizing: 'border-box',
          height:'44px',
          padding:'4px 16px',
          cursor: isSubmitDisabled ? 'not-allowed' : 'pointer',
          backgroundColor: isSubmitDisabled ? 'grey' : '#00895D',
        }}
      >
        Upload
      </button>
      <HowTo isOpen={true} onClose={() => null}/>
      <UserInput
        key={memberDigits}
        isOpen={isDialogOpen}
        onClose={handleDialogClose}
        // @ts-expect-error I genuinely don't give a shit right now if this violates TypeScript conventions
        pdfFile={fileArrayBuffer}
        currentFilename={currentFilename}
        inputFilename={isDigitsMaxicareNumber ? `LOA_${memberDigits}` : `LOA_`}
        isMaxicareNumber={isDigitsMaxicareNumber}
        fourDigits={isDigitsMaxicareNumber ? memberDigits.toString() : ''}
        memberDigits={fullMemberDigits}
      />
    </>
  )
}