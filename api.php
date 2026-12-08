<?php
require 'config.php';
header('Content-Type: application/json');
$a = $_GET['a'] ?? '';
$in = json_decode(file_get_contents('php://input'), true) ?? [];
function out($d, $c = 200) { http_response_code($c); echo json_encode($d); exit; }
if (!isset($_SESSION['cart'])) $_SESSION['cart'] = [];
$cart = &$_SESSION['cart'];
try {
switch ($a) {
case 'products':
    out($pdo->query("SELECT p.id, c.name AS cat, p.name, p.description AS `desc`, CAST(p.price AS DOUBLE) AS price, p.stock FROM products p JOIN categories c ON c.id=p.category_id ORDER BY p.id")->fetchAll());
case 'me':
    $u = $_SESSION['user'] ?? null; $n = 0;
    if ($u) { $s = $pdo->prepare('SELECT COUNT(*) FROM orders WHERE user_id=?'); $s->execute([$u['id']]); $n = (int)$s->fetchColumn(); }
    out(['user' => $u, 'orders' => $n]);
case 'cart':
    out((object)$cart);
case 'cart_set':
    $id = (int)($in['id'] ?? 0); $q = (int)($in['qty'] ?? 0);
    $s = $pdo->prepare('SELECT stock FROM products WHERE id=?'); $s->execute([$id]); $p = $s->fetch();
    if (!$p) out(['error' => 'Unknown product.'], 404);
    if ($q > $p['stock']) out(['error' => 'No more stock for this item.'], 409);
    if ($q <= 0) unset($cart[$id]); else $cart[$id] = $q;
    out((object)$cart);
case 'register':
    $name = trim($in['name'] ?? ''); $email = strtolower(trim($in['email'] ?? '')); $pw = $in['pw'] ?? '';
    if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($pw) < 6) out(['error' => 'Enter your name, a valid email and a password of 6+ characters.'], 400);
    $s = $pdo->prepare('SELECT id FROM users WHERE email=?'); $s->execute([$email]);
    if ($s->fetch()) out(['error' => 'This email already has an account. Log in instead.'], 409);
    $pdo->prepare('INSERT INTO users (name,email,password) VALUES (?,?,?)')->execute([$name, $email, password_hash($pw, PASSWORD_DEFAULT)]);
    $_SESSION['user'] = ['id' => (int)$pdo->lastInsertId(), 'name' => $name];
    out($_SESSION['user']);
case 'login':
    $s = $pdo->prepare('SELECT * FROM users WHERE email=?'); $s->execute([strtolower(trim($in['email'] ?? ''))]); $u = $s->fetch();
    if (!$u || !password_verify($in['pw'] ?? '', $u['password'])) out(['error' => 'Wrong email or password.'], 401);
    $_SESSION['user'] = ['id' => (int)$u['id'], 'name' => $u['name']];
    out($_SESSION['user']);
case 'logout':
    unset($_SESSION['user']); out(['ok' => true]);
case 'checkout':
    if (empty($_SESSION['user'])) out(['error' => 'Log in to place your order.'], 401);
    if (!$cart) out(['error' => 'Your cart is empty.'], 400);
    $pdo->beginTransaction(); $total = 0; $rows = [];
    foreach ($cart as $id => $q) {
        $s = $pdo->prepare('SELECT * FROM products WHERE id=? FOR UPDATE'); $s->execute([$id]); $p = $s->fetch();
        if (!$p || $p['stock'] < $q) { $pdo->rollBack(); out(['error' => 'Not enough stock for ' . ($p['name'] ?? 'an item') . '.'], 409); }
        $total += $p['price'] * $q; $rows[] = [$p, $q];
    }
    $pdo->prepare('INSERT INTO orders (user_id,total) VALUES (?,?)')->execute([$_SESSION['user']['id'], $total]);
    $oid = $pdo->lastInsertId();
    foreach ($rows as [$p, $q]) {
        $pdo->prepare('INSERT INTO order_items (order_id,product_id,quantity,price) VALUES (?,?,?,?)')->execute([$oid, $p['id'], $q, $p['price']]);
        $pdo->prepare('UPDATE products SET stock=stock-? WHERE id=?')->execute([$q, $p['id']]);
    }
    $pdo->commit(); $cart = [];
    out(['order' => (int)$oid]);
default:
    out(['error' => 'Unknown action.'], 404);
}
} catch (Throwable $e) { out(['error' => 'Database error. Check config.php and that MySQL is running.'], 500); }
