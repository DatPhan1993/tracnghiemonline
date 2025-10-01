import React, { useEffect, useRef } from 'react';

// Component để hiển thị nội dung có công thức toán học
function MathContent({ content, className = '' }) {
  const contentRef = useRef(null);

  useEffect(() => {
    if (contentRef.current && window.MathJax) {
      window.MathJax.typesetPromise([contentRef.current]).catch((err) => {
        console.error('MathJax rendering error:', err);
      });
    }
  }, [content]);

  return (
    <div 
      ref={contentRef}
      className={className}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}

export default MathContent;

