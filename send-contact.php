<?php

declare(strict_types=1);

const CONTACT_ADDRESS = 'info@assistjisho.com';
const CONTACT_SUCCESS = 'お問い合わせを送信しました。';
const CONTACT_UNAVAILABLE = '送信できませんでした。時間をおいてもう一度お試しください。';

function respond(int $status, string $message): void
{
    http_response_code($status);
    header('Cache-Control: no-store');

    if (stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['message' => $message], JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=UTF-8');
    $title = $status === 200 ? 'お問い合わせ送信完了' : 'お問い合わせ';
    $displayMessage = $message === CONTACT_UNAVAILABLE
        ? str_replace('。時間を', "。\n時間を", $message)
        : $message;
    ?>
<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <title><?= $title ?> | 株式会社アシスト地所</title>
  <link rel="stylesheet" href="./styles.css?v=20261201-body-wrap" />
</head>
<body>
  <main class="subpage-hero">
    <div class="section-inner subpage-hero__inner">
      <h1 class="subpage-hero__title"><?= $title ?></h1>
      <p class="subpage-hero__lead contact-result__message"><?= htmlspecialchars($displayMessage, ENT_QUOTES, 'UTF-8') ?></p>
      <p><a href="./index.html#contact-form"><u>お問い合わせフォームに戻る</u></a></p>
    </div>
  </main>
</body>
</html>
    <?php
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'お問い合わせフォームから送信してください。');
}

if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') {
    respond(403, 'お問い合わせフォームから送信してください。');
}

// The hidden field helps filter automated submissions.
if (($_POST['contact_website'] ?? '') !== '') {
    respond(200, CONTACT_SUCCESS);
}

$fields = [
    'name' => ['お名前', 100],
    'email' => ['メールアドレス', 254],
    'tel' => ['電話番号', 50],
    'category' => ['お問い合わせ種別', 50],
    'property_url' => ['ふれんずのURL・物件番号', 2000],
    'message' => ['お問い合わせ内容', 5000],
];

$values = [];
foreach ($fields as $key => [$label, $maxLength]) {
    $input = $_POST[$key] ?? '';
    if (!is_string($input)) {
        respond(422, $label . 'をご確認ください。');
    }

    $value = trim($input);
    if (
        ($key !== 'property_url' && $value === '')
        || strlen($value) > $maxLength * 4
        || preg_match('/\A.{0,' . $maxLength . '}\z/su', $value) !== 1
        || ($key !== 'message' && strpbrk($value, "\r\n") !== false)
    ) {
        respond(422, $label . 'をご確認ください。');
    }

    $values[$key] = $value;
}

$replyTo = filter_var($values['email'], FILTER_VALIDATE_EMAIL);
if ($replyTo === false) {
    respond(422, 'メールアドレスをご確認ください。');
}

$categories = [
    '不動産売買・賃貸の仲介',
    '不動産の管理',
    '買取査定',
    'その他',
];
if (!in_array($values['category'], $categories, true)) {
    respond(422, 'お問い合わせ種別をご確認ください。');
}

$body = implode("\n", [
    'お名前：' . $values['name'],
    'メールアドレス：' . $replyTo,
    '電話番号：' . $values['tel'],
    'お問い合わせ種別：' . $values['category'],
    'ふれんずのURL・物件番号：' . $values['property_url'],
    '',
    'お問い合わせ内容',
    $values['message'],
]);
$body = str_replace(["\r\n", "\r"], "\n", $body);
$body = str_replace("\n", "\r\n", $body);

$subject = '=?UTF-8?B?' . base64_encode('不動産に関するお問い合わせ') . '?=';
$encodedBody = chunk_split(base64_encode($body), 68, "\r\n");
$headers = [
    'From' => CONTACT_ADDRESS,
    'Reply-To' => $replyTo,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64',
];

if (!function_exists('mail') || !@mail(CONTACT_ADDRESS, $subject, $encodedBody, $headers, '-f' . CONTACT_ADDRESS)) {
    error_log('Property contact form: mail service did not accept the message.');
    respond(503, CONTACT_UNAVAILABLE);
}

respond(200, CONTACT_SUCCESS);
