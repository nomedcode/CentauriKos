<?php
require dirname(__DIR__, 3) . '/src/bootstrap.php';
method('POST');

logout_user();
ok();
