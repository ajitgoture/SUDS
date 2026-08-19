const PDFDocument = require('pdfkit');

exports.createDonationCertificate = (donation, donor, receiver, type) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // Border
    doc.rect(20, 20, 555, 800).strokeColor('#c2410c').lineWidth(3).stroke();
    doc.rect(25, 25, 545, 790).strokeColor('#ea580c').lineWidth(1).stroke();

    // Header Logo Mock
    doc.fillColor('#ea580c').fontSize(24).font('Helvetica-Bold').text('SUDS', 0, 60, { align: 'center' });
    doc.fillColor('#4b5563').fontSize(10).font('Helvetica').text('Smart Unified Donation System', 0, 90, { align: 'center' });

    doc.moveDown(4);

    // Title
    doc.fillColor('#111827').fontSize(28).font('Helvetica-Bold').text('CERTIFICATE OF APPRECIATION', {
      align: 'center',
      underline: true
    });

    doc.moveDown(2);

    // Content
    doc.fillColor('#374151').fontSize(14).font('Helvetica').text('This certificate is proudly presented to', {
      align: 'center'
    });

    doc.moveDown(1);

    // Donor Name
    doc.fillColor('#ea580c').fontSize(22).font('Helvetica-Bold').text(donor ? donor.name.toUpperCase() : 'DEAR DONOR', {
      align: 'center'
    });

    doc.moveDown(1);

    let textString = '';
    if (type === 'food') {
      textString = `for generously donating surplus food serving approximately ${donation.servingsCount} people. Your act of kindness helped reduce food waste and supported those in need at ${receiver ? receiver.name : 'our local shelters'}.`;
    } else if (type === 'clothes') {
      textString = `for donating a package of ${donation.quantity} pairs of clean, wearable clothes. Your contribution provided warmth and dignity to individuals at ${receiver ? receiver.name : 'our community organizations'}.`;
    } else {
      textString = `for donating life-saving blood units. Your selfless contribution has direct impact on critical patient care and medical emergencies.`;
    }

    doc.fillColor('#4b5563').fontSize(12).font('Helvetica').text(textString, 80, doc.y, {
      align: 'center',
      width: 435,
      lineGap: 4
    });

    doc.moveDown(3);

    // Details Table Mock
    doc.fillColor('#1f2937').fontSize(12).font('Helvetica-Bold').text('Donation Reference Details:', 80, doc.y);
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Certificate ID: CERT-${donation._id.toString().toUpperCase()}`, 80);
    doc.text(`Date of Completion: ${new Date(donation.updatedAt).toLocaleDateString()}`, 80);
    if (donation.assignedNgo) {
      doc.text(`Redistribution Partner (NGO): Verified Volunteer Agent`, 80);
    }

    doc.moveDown(4);

    // Signatures
    const finalY = doc.y;
    doc.lineWidth(1).strokeColor('#9ca3af');
    
    // Line 1
    doc.moveTo(100, finalY).lineTo(230, finalY).stroke();
    doc.text('SUDS Coordinator', 100, finalY + 10, { width: 130, align: 'center' });

    // Line 2
    doc.moveTo(365, finalY).lineTo(495, finalY).stroke();
    doc.text('Verification Partner', 365, finalY + 10, { width: 130, align: 'center' });

    doc.end();
  });
};
