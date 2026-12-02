<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Correo de texto (y HTML opcional). Se usa para todos los avisos de la tienda y
 * el formulario de contacto, con los mismos textos que el API Node.
 */
class PlainMessage extends Mailable
{
    public function __construct(
        public string $subjectLine,
        public string $body,
        public ?string $htmlBody = null,
        public ?string $replyToAddress = null,
        public string $kind = 'generic',
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subjectLine,
            replyTo: $this->replyToAddress ? [new Address($this->replyToAddress)] : [],
        );
    }

    public function content(): Content
    {
        return new Content(
            text: 'mail.plain',
            htmlString: $this->htmlBody,
            with: ['body' => $this->body],
        );
    }
}
