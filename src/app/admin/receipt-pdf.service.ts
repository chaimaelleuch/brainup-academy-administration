
import { Injectable } from '@angular/core';
import {
  Content,
  TDocumentDefinitions,
  TVirtualFileSystem
} from 'pdfmake/interfaces';
import { AdminReceipt } from '../admin/admin-operations.service';

const academyAddress =
  'Nasria, avenue de Carthage — Iheb Center, 4e étage, Sfax';

const academyPhones =
  '22 648 855 / 22 627 555';

const academySlogan =
  'Petites mains, talents de demain.';

const COLORS = {
  teal: '#0E8A96',
  turquoise: '#1AA6A6',
  orange: '#F7841E',
  dark: '#0B3B44',
  text: '#34565C',
  muted: '#71878B',
  light: '#F3F9FA',
  border: '#DCEAEC',
  white: '#FFFFFF',
  paleOrange: '#FFF5EB',
  paleTeal: '#EAF6F6'
};

@Injectable({ providedIn: 'root' })
export class ReceiptPdfService {

  async download(receipt: AdminReceipt): Promise<void> {

    const [
      { default: pdfMake },
      { default: virtualFileSystem }
    ] = await Promise.all([
      import('pdfmake/build/pdfmake'),
      import('pdfmake/build/vfs_fonts')
    ]);

    pdfMake.addVirtualFileSystem(
      virtualFileSystem as TVirtualFileSystem
    );

    // LOGO
    const imageResponse = await fetch('assets/brainup-logo.png');

    if (!imageResponse.ok) {
      throw new Error(
        'Le logo BrainUp est introuvable pour le reçu.'
      );
    }

    const imageBytes = new Uint8Array(
      await imageResponse.arrayBuffer()
    );

    const logo = `data:image/png;base64,${this.toBase64(imageBytes)}`;

    // COORDONNÉES
    const contactDetails = [
  academyAddress,
  `Téléphone : ${academyPhones}`
].join('\n');

    // MENTIONS FISCALES
    const fiscalContent: Content[] = [];

    if (receipt['tax_identifier']) {
      fiscalContent.push({
        text: `Identifiant fiscal : ${receipt['tax_identifier']}`,
        style: 'fiscal',
        alignment: 'center',
        margin: [0, 5, 0, 0]
      });
    }

    if (receipt['fiscal_mention']) {
      fiscalContent.push({
        text: receipt['fiscal_mention'],
        style: 'fiscal',
        alignment: 'center',
        margin: [0, 4, 0, 0]
      });
    }

    const document: TDocumentDefinitions = {

      pageSize: 'A4',

      pageMargins: [42, 38, 42, 42],

      background: [
        {
          canvas: [
            {
              type: 'rect',
              x: 0,
              y: 0,
              w: 595.28,
              h: 7,
              color: COLORS.teal
            },
            {
              type: 'rect',
              x: 0,
              y: 7,
              w: 150,
              h: 3,
              color: COLORS.orange
            }
          ]
        }
      ],

      content: [

        // ==========================================
        // EN-TÊTE BRAINUP
        // ==========================================

        {
          table: {
            widths: ['auto', '*'],
            body: [
              [
               {
  image: logo,
  width: 95,
  margin: [0, -5, 0, 0],
  alignment: 'left'
},
                {
                  stack: [
                    {
                     text: 'BrainUp Innovation Academy',
                      style: 'brand',
                      alignment: 'right'
                    },
                    {
                      text: 'ACADÉMIE D’INNOVATION ET DE TECHNOLOGIES',
                      style: 'brandSubtitle',
                      alignment: 'right',
                      margin: [0, 5, 0, 0]
                    },
                  ],
margin: [0, 0, 0, 0]                }
              ]
            ]
          },
          layout: 'noBorders',
          margin: [0, -8, 0, 25]
        },

        // ==========================================
        // TITRE DU REÇU
        // ==========================================

        {
          canvas: [
            {
              type: 'rect',
              x: 0,
              y: 0,
              w: 511,
              h: 92,
              r: 8,
              color: COLORS.light
            },
            {
              type: 'rect',
              x: 0,
              y: 0,
              w: 5,
              h: 92,
              color: COLORS.teal
            },
            {
              type: 'rect',
              x: 5,
              y: 0,
              w: 3,
              h: 92,
              color: COLORS.orange
            }
          ],
          margin: [0, 0, 0, -92]
        },

        {
          stack: [
            {
              text: 'REÇU DE PAIEMENT',
              style: 'title',
              alignment: 'center',
              margin: [0, 7, 0, 8]
            },
            {
              text: `N° ${receipt.receipt_number}`,
              style: 'receiptNumber',
              alignment: 'center'
            },
            {
              text: `Émis le ${this.formatDate(receipt.issued_at)}`,
              style: 'date',
              alignment: 'center',
              margin: [0, 5, 0, 0]
            }
          ],
          margin: [0, 13, 0, 25]
        },

        // ==========================================
        // INFORMATIONS PARENT / ÉLÈVE
        // ==========================================

        {
          text: 'INFORMATIONS DU DOSSIER',
          style: 'sectionTitle',
          margin: [0, 0, 0, 10]
        },

        {
          table: {
            widths: ['*', '*'],
            body: [

              [
                {
                  stack: [
                    { text: 'PARENT', style: 'label' },
                    {
                      text: receipt.parent_name,
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.light,
                  margin: [10, 9, 10, 9]
                },
                {
                  stack: [
                    { text: 'ÉLÈVE', style: 'label' },
                    {
                      text: receipt.child_name,
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.light,
                  margin: [10, 9, 10, 9]
                }
              ],

              [
                {
                  stack: [
                    { text: 'FORMULE', style: 'label' },
                    {
                      text: receipt.plan_name,
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.white,
                  margin: [10, 9, 10, 9]
                },
                {
                  stack: [
                    { text: 'MODE DE PAIEMENT', style: 'label' },
                    {
                      text: receipt.payment_method,
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.white,
                  margin: [10, 9, 10, 9]
                }
              ],

              [
                {
                  stack: [
                    { text: 'DATE D’INSCRIPTION', style: 'label' },
                    {
                      text: this.formatDate(receipt.enrollment_date),
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.light,
                  margin: [10, 9, 10, 9]
                },
                {
                  stack: [
                    { text: 'PÉRIODE DE FORMATION', style: 'label' },
                    {
                      text: `${this.formatDate(receipt.start_date)} – ${this.formatDate(receipt.end_date)}`,
                      style: 'value'
                    }
                  ],
                  fillColor: COLORS.light,
                  margin: [10, 9, 10, 9]
                }
              ]

            ]
          },

          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0.5,
            hLineColor: () => COLORS.border,
            vLineColor: () => COLORS.border,
            paddingLeft: () => 2,
            paddingRight: () => 2,
            paddingTop: () => 2,
            paddingBottom: () => 2
          },

          margin: [0, 0, 0, 19]
        },

        // ==========================================
        // DESCRIPTION
        // ==========================================


        // ==========================================
        // RÉCAPITULATIF FINANCIER
        // ==========================================

        {
          text: 'RÉCAPITULATIF FINANCIER',
          style: 'sectionTitle',
          margin: [0, 0, 0, 10]
        },

        {
          table: {
            widths: ['*', 'auto'],

            body: [

              [
                {
                  text: 'Montant de ce versement',
                  style: 'amountLabel',
                  fillColor: COLORS.light,
                  margin: [11, 12, 11, 12]
                },
                {
                  text: this.formatMoney(receipt.payment_amount),
                  style: 'amount',
                  fillColor: COLORS.light,
                  margin: [11, 12, 11, 12]
                }
              ],

              [
                {
                  text: 'Montant total du dossier',
                  style: 'amountLabel',
                  margin: [11, 11, 11, 11]
                },
                {
                  text: this.formatMoney(receipt.enrollment_total_amount),
                  style: 'amount',
                  margin: [11, 11, 11, 11]
                }
              ],

              [
                {
                  text: 'Total cumulé payé',
                  style: 'amountLabel',
                  fillColor: COLORS.light,
                  margin: [11, 11, 11, 11]
                },
                {
                  text: this.formatMoney(receipt.cumulative_paid),
                  style: 'amount',
                  fillColor: COLORS.light,
                  margin: [11, 11, 11, 11]
                }
              ],

              [
                {
                  text: 'Reste à payer',
                  style: 'balanceLabel',
                  fillColor: COLORS.dark,
                  margin: [11, 13, 11, 13]
                },
                {
                  text: this.formatMoney(receipt.remaining_balance),
                  style: 'balance',
                  fillColor: COLORS.dark,
                  margin: [11, 13, 11, 13]
                }
              ]

            ]
          },

          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0,
            hLineColor: () => COLORS.border,
            paddingLeft: () => 0,
            paddingRight: () => 0,
            paddingTop: () => 0,
            paddingBottom: () => 0
          },

          margin: [0, 0, 0, 25]
        },

        // ==========================================
        // SIGNATURE
        // ==========================================

        {
          text: 'SIGNATURE',
          style: 'sectionTitle',
          margin: [0, 0, 0, 10]
        },

        {
          table: {
            widths: ['*', 'auto'],
            body: [
              [
                {
                  stack: [
                  
                    {
                      canvas: [
                        {
                          type: 'line',
                          x1: 0,
                          y1: 0,
                          x2: 190,
                          y2: 0,
                          lineWidth: 0.8,
                          lineColor: COLORS.muted
                        }
                      ],
                      margin: [0, 34, 0, 0]
                    }
                  ],
                  margin: [0, 0, 0, 0]
                },
                
            
              ]
            ]
          },
          layout: 'noBorders',
          margin: [0, 0, 0, 22]
        },

        // ==========================================
        // PIED DE PAGE / CONTACT
        // ==========================================

        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: 511,
              y2: 0,
              lineWidth: 1,
              lineColor: COLORS.border
            },
            {
              type: 'rect',
              x: 0,
              y: 0,
              w: 75,
              h: 2,
              color: COLORS.orange
            }
          ],
          margin: [0, 0, 0, 12]
        },

        {
          text: contactDetails,
          style: 'contact',
          alignment: 'center',
          margin: [0, 0, 0, 5]
        },

        ...fiscalContent,

        {
          text:  academySlogan,
          style: 'slogan',
          alignment: 'center',
          margin: [0, 9, 0, 0]
        }

      ],

      // ==========================================
      // STYLES
      // ==========================================

      styles: {

        brand: {
          fontSize: 13,
          bold: true,
          color: COLORS.dark,
          characterSpacing: 0.3
        },

        brandSubtitle: {
          fontSize: 7,
          bold: true,
          color: COLORS.teal,
          characterSpacing: 0.5
        },

        brandTagline: {
          fontSize: 7,
          bold: true,
          color: COLORS.orange,
          characterSpacing: 0.7
        },

        documentLabel: {
          fontSize: 7,
          bold: true,
          color: COLORS.orange,
          characterSpacing: 2
        },

        title: {
          fontSize: 21,
          bold: true,
          color: COLORS.dark,
          characterSpacing: 0.7
        },

        receiptNumber: {
          fontSize: 10,
          bold: true,
          color: COLORS.teal
        },

        date: {
          fontSize: 8,
          color: COLORS.muted
        },

        sectionTitle: {
          fontSize: 9,
          bold: true,
          color: COLORS.dark,
          characterSpacing: 0.8
        },

        label: {
          fontSize: 7,
          bold: true,
          color: COLORS.teal,
          characterSpacing: 0.6,
          margin: [0, 0, 0, 5]
        },

        value: {
          fontSize: 10,
          bold: true,
          color: COLORS.dark
        },

        description: {
          fontSize: 9,
          color: COLORS.text,
          lineHeight: 1.5
        },

        amountLabel: {
          fontSize: 9,
          color: COLORS.text,
          bold: false
        },

        amount: {
  fontSize: 9,
  bold: true,
  color: COLORS.dark,
  alignment: 'right',
  characterSpacing: 0.3,
  noWrap: true
},

        balanceLabel: {
          fontSize: 10,
          bold: true,
          color: COLORS.white
        },

        balance: {
          fontSize: 12,
          bold: true,
          color: COLORS.white,
          alignment: 'right'
        },

        signatureLabel: {
          fontSize: 8,
          color: COLORS.muted
        },

        signatureBrand: {
          fontSize: 12,
          bold: true,
          color: COLORS.teal,
          characterSpacing: 1
        },

        contact: {
          fontSize: 8,
          color: COLORS.muted,
          lineHeight: 1.4
        },

        fiscal: {
          fontSize: 8,
          color: COLORS.text,
          lineHeight: 1.35
        },

        slogan: {
          fontSize: 9,
          bold: true,
          italics: true,
          color: COLORS.teal
        }

      },

      defaultStyle: {
        font: 'Roboto'
      }

    };

    pdfMake
      .createPdf(document)
      .download(`${receipt.receipt_number}.pdf`);
  }

  // ==========================================
  // FORMATAGE DES DATES
  // ==========================================

  private formatDate(value: string): string {

    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Tunis',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(
      new Date(`${value.slice(0, 10)}T12:00:00+01:00`)
    );
  }

  // ==========================================
  // FORMATAGE DES MONTANTS
  // ==========================================
private formatMoney(value: number): string {
  const formatted = new Intl.NumberFormat('fr-TN', {
    useGrouping: false,
    minimumFractionDigits: 3,
    maximumFractionDigits: 3
  }).format(value);

  return `${formatted} DT`;
}

  // ==========================================
  // CONVERSION DU LOGO EN BASE64
  // ==========================================

  private toBase64(bytes: Uint8Array): string {

    let binary = '';

    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }

    return btoa(binary);
  }

}
