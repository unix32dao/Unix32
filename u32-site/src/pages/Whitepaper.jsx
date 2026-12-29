import React, { memo, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { logoBase64 } from '/public/images/logo';
import { useWhitepaperSections } from '../data/whitepaperSections';
import ContractAddresses from '../components/ContractAddresses';

const loadFont = async (doc, fontName, regularPath, boldPath, lang) => {
  try {
    const regularResponse = await fetch(regularPath, { cache: 'force-cache' });
    if (!regularResponse.ok) {
      throw new Error(`Failed to fetch ${fontName} regular font: ${regularResponse.statusText}`);
    }
    const regularFontData = await regularResponse.arrayBuffer();
    const base64RegularFont = btoa(
      new Uint8Array(regularFontData).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    doc.addFileToVFS(`${fontName}-Regular.ttf`, base64RegularFont);
    doc.addFont(`${fontName}-Regular.ttf`, fontName, 'normal');

    const boldResponse = await fetch(boldPath, { cache: 'force-cache' });
    if (!boldResponse.ok) {
      throw new Error(`Failed to fetch ${fontName} bold font: ${boldResponse.statusText}`);
    }
    const boldFontData = await boldResponse.arrayBuffer();
    const base64BoldFont = btoa(
      new Uint8Array(boldFontData).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    doc.addFileToVFS(`${fontName}-Bold.ttf`, base64BoldFont);
    doc.addFont(`${fontName}-Bold.ttf`, fontName, 'bold');

    doc.setFont(fontName, 'normal');
    console.log(`Successfully loaded ${fontName} font for ${lang}`);
    return true;
  } catch (err) {
    console.error(`Failed to load ${fontName} font for ${lang}:`, err);
    doc.setFont('helvetica', 'normal');
    return false;
  }
};

const cleanContent = (text, preserveHtml = false) => {
  if (preserveHtml) {
    const html = String(text || '')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/\\geqslant/g, '≥')
      .replace(/’/g, "'")
      .trim();
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['strong', 'code', 'em', 'b', 'br', 'a'],
      ALLOWED_ATTR: ['href', 'target', 'rel'],
    });
  }
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`(.*?)`/g, '$1')
    .replace(/\*/g, '')
    .replace(/\$/g, '')
    .replace(/\\geqslant/g, '≥')
    .replace(/%/g, '%')
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
};

function Whitepaper() {
  const { t, i18n } = useTranslation();
  const [error, setError] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const sections = useWhitepaperSections();

  // 将 fontConfig 移至组件外部，作为静态常量


  const generatePDF = useCallback(async () => {
    setError(null);
    setIsGenerating(true);
    try {
      const doc = new jsPDF({ compress: true });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 15;
      let y = margin;

      const isRTL = ['ar', 'he', 'fa', 'ur'].includes(i18n.language);
      if (isRTL) {
        doc.setLanguage(i18n.language);
        doc.setFont('helvetica');
      }

      const font = fontConfig[i18n.language] || fontConfig['en'];
      const fontLoaded = await loadFont(doc, font.name, font.regular, font.bold, i18n.language);

      if (!fontLoaded) {
        setError(t('whitepaperErrorLoadingFont', { lang: i18n.language }) || `Failed to load font for ${i18n.language}, using fallback.`);
        setIsGenerating(false);
        return;
      }

      // 定义 addHeader 和 addFooter 作为普通函数（移除 useCallback）
      const addHeader = () => {
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont(fontLoaded ? font.name : 'helvetica', 'normal');
        const headerText = `Unix32 Whitepaper - ${t('whitepaperVersion')}`;
        doc.text(headerText, margin, 10, { align: isRTL ? 'right' : 'left' });
        const dateText = t('whitepaperDate');
        doc.text(dateText, pageWidth - margin, 10, { align: isRTL ? 'left' : 'right' });
        doc.line(margin, 15, pageWidth - margin, 15);
      };

      const addFooter = () => {
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(8);
        doc.setFont(fontLoaded ? font.name : 'helvetica', 'normal');
        const footerText = t('whitepaperAllRightsReserved');
        doc.text(footerText, pageWidth / 2, pageHeight - 5, { align: 'center' });
      };

      try {
        doc.addImage(logoBase64, 'PNG', pageWidth / 2 - 20, y, 40, 40, undefined, 'FAST');
        y += 45;
      } catch (err) {
        console.error('Failed to add logo:', err);
        setError(t('whitepaperErrorLoadingLogo'));
        setIsGenerating(false);
        return;
      }

      doc.setFontSize(20);
      doc.setFont(fontLoaded ? font.name : 'helvetica', 'bold');
      const titleText = cleanContent(t('whitepaperTitle'));
      doc.text(titleText, pageWidth / 2, y, { align: 'center' });
      y += 12;

      doc.setFontSize(12);
      doc.setFont(fontLoaded ? font.name : 'helvetica', 'normal');
      const metaText = cleanContent(`${t('whitepaperVersion')}\n${t('whitepaperDate')}\n${t('whitepaperAuthor')}`);
      const metaLines = metaText.split('\n');
      doc.text(metaLines, pageWidth / 2, y, { align: 'center' });
      y += 18;

      // 代币分配表数据（基于白皮书结构）
      const tokenDistributionData = [
        [t('allocLP') || '流动性', '50%', '1,073,741,824 U32', t('allocLPNote') || '', '—'],
        [t('allocCommunity') || '社区空投/活动池', '35%', '751,619,276 U32', t('allocCommunityNote') || '', '—'],
        [t('allocEcosystem') || '公开生态金库', '13%', '279,172,874 U32', t('allocEcosystemNote') || '', '—'],
        [t('allocOps') || '运营金库', '2%', '42,949,673 U32', t('allocOpsNote') || '', '—'],
        [t('allocTeam') || '团队', '0%', '0 U32', t('allocTeamNote') || '', '—']
      ];

      // 合约地址表数据
      const contractData = [
        ['U32', import.meta.env.VITE_CONTRACT_ADDRESS || '—']
      ];

      sections.forEach((section) => {
        if (y > pageHeight - margin - 20) {
          addFooter();
          doc.addPage();
          addHeader();
          y = margin + 10;
        }
        doc.setFontSize(15);
        doc.setFont(fontLoaded ? font.name : 'helvetica', 'bold');
        const sectionTitle = cleanContent(section.title);
        doc.text(sectionTitle, isRTL ? pageWidth - margin : margin, y, { align: isRTL ? 'right' : 'left' });
        y += 10;

        section.subSections?.forEach((sub) => {
          doc.setFontSize(13);
          doc.setFont(fontLoaded ? font.name : 'helvetica', 'bold');
          const subTitle = cleanContent(sub.subTitle);
          doc.text(subTitle, isRTL ? pageWidth - margin : margin, y, { align: isRTL ? 'right' : 'left' });
          y += 7;

          if (sub.subTitle === t('whitepapersubTitleTokenDistribution')) {
            autoTable(doc, {
              startY: y,
              head: [[t('whitepaperCategory'), t('whitepaperPercentage'), t('whitepaperTotalTokens'), t('whitepaperVestingSchedule'), t('whitepaperMonthlyRelease')]],
              body: tokenDistributionData,
              theme: 'grid',
              styles: { 
                font: fontLoaded ? font.name : 'helvetica', 
                fontSize: 9, 
                halign: isRTL ? 'right' : 'left',
                cellPadding: 3
              },
              headStyles: { fillColor: [200, 200, 200] }
            });
            y = doc.lastAutoTable.finalY + 11;
          } else if (sub.subTitle === t('whitepapersubTitleContractAddresses')) {
            autoTable(doc, {
              startY: y,
              head: [[t('whitepaperToken'), t('whitepaperAddress')]],
              body: contractData,
              theme: 'grid',
              styles: {
                font: fontLoaded ? font.name : 'helvetica',
                fontSize: 10,
                halign: isRTL ? 'right' : 'left',
                cellPadding: 5
              },
              columnStyles: {
                1: { halign: 'left', fontStyle: 'bold' }
              },
              headStyles: { fillColor: [200, 200, 200] }
            });
            y = doc.lastAutoTable.finalY + 11;
          } else {
            sub.subContent.forEach((content) => {
              if (content.type === 'text') {
                doc.setFontSize(10);
                doc.setFont(fontLoaded ? font.name : 'helvetica', 'normal');
                const splitText = doc.splitTextToSize(cleanContent(content.content), pageWidth - 2 * margin);
                splitText.forEach((line) => {
                  if (y > pageHeight - margin - 10) {
                    addFooter();
                    doc.addPage();
                    addHeader();
                    y = margin + 10;
                  }
                  doc.text(line, isRTL ? pageWidth - margin : margin, y, { align: isRTL ? 'right' : 'left' });
                  y += 5;
                });
              } else if (content.type === 'list') {
                content.items.forEach((item) => {
                  doc.setFontSize(10);
                  doc.setFont(fontLoaded ? font.name : 'helvetica', 'normal');
                  const splitText = doc.splitTextToSize(`• ${cleanContent(item)}`, pageWidth - 2 * margin - 5);
                  splitText.forEach((line) => {
                    if (y > pageHeight - margin - 10) {
                      addFooter();
                      doc.addPage();
                      addHeader();
                      y = margin + 10;
                    }
                    doc.text(line, isRTL ? pageWidth - margin : margin, y, { align: isRTL ? 'right' : 'left' });
                    y += 5;
                  });
                });
              } else if (content.type === 'subtitle') {
                doc.setFontSize(11);
                doc.setFont(fontLoaded ? font.name : 'helvetica', 'bold');
                const subTitle = cleanContent(content.content);
                doc.text(subTitle, isRTL ? pageWidth - margin : margin, y, { align: isRTL ? 'right' : 'left' });
                y += 7;
              }
            });
            y += 5;
          }
        });
      });

      addFooter();
      doc.save(`U32-Whitepaper_${i18n.language}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setError('PDF 生成过程中出现错误。请检查控制台日志并重试。');
    } finally {
      setIsGenerating(false);
    }
  }, [sections, i18n.language, t]);

  return (
    <div className="container">
      <Helmet>
        <title>{t('whitepaperTitle')} | Unix32</title>
        <meta name="description" content={t('whitepaperMetaDescriptionWhitepaper')} />
        <meta name="keywords" content={t('whitepaperMetaKeywordsWhitepaper')} />
      </Helmet>
      <main aria-labelledby="whitepaper-heading" className="space-y-12">
        <header className="text-center">
          <h1 id="whitepaper-heading" className="glowing-text text-4xl sm:text-5xl md:text-6xl font-extrabold text-black-400 fade-in">
            {t('whitepaperTitle')}
          </h1>
        </header>

        {sections.map((section) => (
          <section
            key={section.id}
            id={`section-${section.id}`}
            className="card"
            aria-labelledby={`section-${section.id}-heading`}
          >
            <h2 id={`section-${section.id}-heading`} className="text-2xl sm:text-3xl font-semibold text-black-400 mb-4">
              {section.title}
            </h2>
            {section.subSections?.map((sub, subIndex) => (
              <div key={subIndex} className="mb-6">
                <h3 className="text-xl font-semibold text-black-200 mb-3 flex items-center">
                  <span className="dot" aria-hidden="true"></span>
                  {sub.subTitle}
                </h3>
                {sub.subTitle === t('whitepapersubTitleContractAddresses') ? (
                  <ContractAddresses />
                ) : (
                  <div className="text-black-300 ltr:ml-4 rtl:mr-4 prose prose-sm max-w-none">
                    {sub.subContent.map((content, idx) => (
                      <div key={idx} className="mb-4">
                        {content.type === 'text' && (
                          <p className="mb-2" dangerouslySetInnerHTML={{ __html: cleanContent(content.content, true) }} />
                        )}
                        {content.type === 'subtitle' && (
                          <h4 className="text-lg font-semibold text-black-200 mb-2 flex items-center">
                            <span className="dot" aria-hidden="true"></span>
                            {content.content}
                          </h4>
                        )}
                        {content.type === 'list' && (
                          <ul className="list-disc ltr:ml-6 rtl:mr-6 space-y-1">
                            {content.items.map((item, itemIdx) => (
                              <li key={itemIdx} className="mb-1" dangerouslySetInnerHTML={{ __html: cleanContent(item, true) }} />
                            ))}
                          </ul>
                        )}
                        {content.type === 'table' && content.data && (
                          <table className="w-full text-left border-collapse border border-black-300">
                            <thead>
                              <tr className="border-b border-black-700 bg-black-100">
                                {content.headers?.map((header, hIdx) => (
                                  <th key={hIdx} className="py-3 px-4 font-semibold">{header}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {content.data.map((row, rowIdx) => (
                                <tr key={rowIdx} className="border-b border-black-300 hover:bg-black-50">
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="py-3 px-4">{cell}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}

        <section className="text-center py-6 max-w-4xl mx-auto">
          <button
            onClick={generatePDF}
            className="btn-neon text-black-500 hover:text-black-600 bg-black-700 focus:outline-none focus:ring-2 focus:ring-black-400 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isGenerating}
            aria-label={t('whitepaperDownload')}
            aria-live="polite"
          >
            {isGenerating ? t('whitepaperGenerating') : t('whitepaperDownload')}
          </button>
          <Link
            to="/whitepaper/html"
            className="btn-neon ltr:ml-4 rtl:mr-4 text-black-500 hover:text-black-600 bg-black-700 transition-colors focus:outline-none focus:ring-2 focus:ring-black-400"
            aria-label={t('whitepaperViewHtml')}
          >
            {t('whitepaperViewHtml')}
          </Link>
          {error && (
            <p className="text-red-600 mt-4" role="alert" aria-live="assertive">
              {error}
            </p>
          )}
        </section>

        <section className="py-6 max-w-4xl mx-auto">
          <figure>
            <img
              src="/images/whitepaper-hero.webp"
              srcSet="/images/whitepaper-hero-sm.webp 640w, /images/whitepaper-hero-md.webp 1280w, /images/whitepaper-hero.webp 1920w, /images/whitepaper-hero-sm.avif 640w, /images/whitepaper-hero-md.avif 1280w, /images/whitepaper-hero.avif 1920w"
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              alt={t('whitepaperImageAlt') || 'Unix32 白皮书插图'}
              className="w-full brand-art object-contain aspect-[16/9]"
              loading="lazy"
              onError={(e) => { e.target.src = '/images/logo.webp'; }}
            />
            <figcaption className="text-center text-sm text-black-300 mt-2">
              {t('whitepaperImageAlt') || 'Unix32 白皮书插图'}
            </figcaption>
          </figure>
        </section>
      </main>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="back-to-top fixed bottom-4 right-4 hidden md:block"
        aria-label={t('whitepaperBackToTop')}
      >
        ↑
      </button>
    </div>
  );
}

export default memo(Whitepaper);
  const fontConfig = {
    ar: { name: 'NotoSansArabic', regular: '/fonts/NotoSansArabic-Regular.ttf', bold: '/fonts/NotoSansArabic-Bold.ttf' },
    ko: { name: 'NotoSansKR', regular: '/fonts/NotoSansKR-Regular.ttf', bold: '/fonts/NotoSansKR-Bold.ttf' },
    ja: { name: 'NotoSansJP', regular: '/fonts/NotoSansJP-Regular.ttf', bold: '/fonts/NotoSansJP-Bold.ttf' },
    th: { name: 'NotoSansThai', regular: '/fonts/NotoSansThai-Regular.ttf', bold: '/fonts/NotoSansThai-Bold.ttf' },
    zh: { name: 'NotoSansSC', regular: '/fonts/NotoSansSC-Regular.ttf', bold: '/fonts/NotoSansSC-Bold.ttf' },
    en: { name: 'NotoSans', regular: '/fonts/NotoSans-Regular.ttf', bold: '/fonts/NotoSans-Bold.ttf' },
    he: { name: 'NotoSansHebrew', regular: '/fonts/NotoSansHebrew-Regular.ttf', bold: '/fonts/NotoSansHebrew-Bold.ttf' },
    fa: { name: 'NotoSansArabic', regular: '/fonts/NotoSansArabic-Regular.ttf', bold: '/fonts/NotoSansArabic-Bold.ttf' },
    ur: { name: 'NotoSansArabic', regular: '/fonts/NotoSansArabic-Regular.ttf', bold: '/fonts/NotoSansArabic-Bold.ttf' },
    hi: { name: 'NotoSansDevanagari', regular: '/fonts/NotoSansDevanagari-Regular.ttf', bold: '/fonts/NotoSansDevanagari-Bold.ttf' },
    bn: { name: 'NotoSansBengali', regular: '/fonts/NotoSansBengali-Regular.ttf', bold: '/fonts/NotoSansBengali-Bold.ttf' },
    si: { name: 'NotoSansSinhala', regular: '/fonts/NotoSansSinhala-Regular.ttf', bold: '/fonts/NotoSansSinhala-Bold.ttf' },
    my: { name: 'NotoSansMyanmar', regular: '/fonts/NotoSansMyanmar-Regular.ttf', bold: '/fonts/NotoSansMyanmar-Bold.ttf' },
    km: { name: 'NotoSansKhmer', regular: '/fonts/NotoSansKhmer-Regular.ttf', bold: '/fonts/NotoSansKhmer-Bold.ttf' }
  };