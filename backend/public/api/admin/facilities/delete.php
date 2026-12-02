<?php
require dirname(__DIR__, 4) . '/src/bootstrap.php';
method('POST');

require_user('admin');
q('DELETE FROM facilities WHERE id = ?', [int_in('id', 1)]);
ok();
