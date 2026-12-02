<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('GET');

ok(array_column(rows("SELECT DISTINCT city FROM kos WHERE status = 'active' ORDER BY city"), 'city'));
