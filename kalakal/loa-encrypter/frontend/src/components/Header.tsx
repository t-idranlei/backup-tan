import React from 'react';

interface HeaderProps {
  title: string;
};

const supportedFilesArray: string[] = [
  "- Outpatient Letter of Authorization",
  "- Laboratory And Procedures Form"
];

const Header: React.FC<HeaderProps> = ({ title }) => {
  const openSupportedFilesAlert = () => {
    alert("Currently supported files are:\n" + supportedFilesArray.join('\n'));
  }

  return (
    <>
      <header className="header" style={styles}>
        <h1 className="header-title" style={textStyles}>{title}</h1>
        <h1 style={{
          fontSize: '0.95rem',
          color: 'white'
        }}
        >
          <button
            style={{
              background: 'none',
              border: 'none',
              font: 'inherit',
              letterSpacing: 'inherit',
              color: 'inherit',
              cursor: 'pointer',
              padding: 0,
            }}
            onClick={() => openSupportedFilesAlert()}
          >
            Supported Files
          </button>
        </h1>
      </header>
    </>
  );
};

const styles: React.CSSProperties = {
    height: '16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    backgroundColor: '#6600CC',
    borderBottom: '1px solid #dee2e6',
};

const textStyles: React.CSSProperties = {
    fontSize: '1.25rem',
    color: 'white'
};

export default Header;
