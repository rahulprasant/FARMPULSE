"""
Admin Panel API Blueprint
Provides all admin endpoints for the FARMPULSE admin dashboard.
All routes are protected with admin-role authentication.
"""
import json
import traceback
from datetime import datetime, timezone, timedelta
from functools import wraps
from flask import Blueprint, request, jsonify
from flask_login import current_user
from sqlalchemy import func

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

# Injected references — set by init_admin_api()
_db = None
_User = None
_ConsumerOrder = None
_DeliveryTask = None
_AdminActionLog = None
_SystemErrorLog = None
_SupportTicket = None
_TicketReply = None
_DistributorInventory = None
_get_current_user = None


def init_admin_api(db, User, ConsumerOrder, DeliveryTask, AdminActionLog,
                   SystemErrorLog, SupportTicket, TicketReply, DistributorInventory,
                   get_current_user_from_request):
    """Call from app.py after all models are defined to inject references."""
    global _db, _User, _ConsumerOrder, _DeliveryTask, _AdminActionLog
    global _SystemErrorLog, _SupportTicket, _TicketReply, _DistributorInventory
    global _get_current_user
    _db = db
    _User = User
    _ConsumerOrder = ConsumerOrder
    _DeliveryTask = DeliveryTask
    _AdminActionLog = AdminActionLog
    _SystemErrorLog = SystemErrorLog
    _SupportTicket = SupportTicket
    _TicketReply = TicketReply
    _DistributorInventory = DistributorInventory
    _get_current_user = get_current_user_from_request


def utcnow():
    return datetime.now(timezone.utc)


def get_admin_user():
    """Get the current user and verify they are an admin."""
    user = _get_current_user()
    if not user:
        return None, (jsonify({'message': 'Authentication required', 'code': 'AUTH_REQUIRED'}), 401)
    if user.role != 'admin':
        return None, (jsonify({'message': 'Admin access required', 'code': 'FORBIDDEN'}), 403)
    return user, None


def admin_required(f):
    """Decorator that requires admin role."""
    @wraps(f)
    def decorated(*args, **kwargs):
        admin, err = get_admin_user()
        if err:
            return err
        request.admin_user = admin
        return f(*args, **kwargs)
    return decorated


def log_admin_action(admin_id, action, target_type=None, target_id=None, details=None):
    """Record an admin action in the audit log."""
    try:
        entry = _AdminActionLog(
            admin_id=admin_id,
            action=action,
            target_type=target_type,
            target_id=str(target_id) if target_id else None,
            details=json.dumps(details) if details else None,
        )
        _db.session.add(entry)
        _db.session.commit()
    except Exception as e:
        _db.session.rollback()
        print(f"[ADMIN LOG] Failed to log action: {e}")


# ==================== DASHBOARD STATS ====================

@admin_bp.route('/stats', methods=['GET'])
@admin_required
def dashboard_stats():
    """Get system-wide statistics for the admin dashboard."""
    try:
        total_farmers = _User.query.filter_by(role='farmer').count()
        total_distributors = _User.query.filter_by(role='distributor').count()
        total_consumers = _User.query.filter_by(role='consumer').count()
        active_delivery_partners = _User.query.filter_by(role='delivery_partner').filter(
            _User.is_suspended != True  # noqa: E712
        ).count()
        total_orders = _ConsumerOrder.query.count()

        # Platform revenue is 2% commission on every paid transaction
        gross_result = _db.session.query(
            func.sum(_ConsumerOrder.price_per_kg * _ConsumerOrder.quantity)
        ).filter(_ConsumerOrder.payment_status == 'paid').scalar()
        gross_revenue = float(gross_result) if gross_result else 0.0
        total_revenue = round(gross_revenue * 0.02, 2)

        active_deliveries = _DeliveryTask.query.filter(
            _DeliveryTask.status.in_(['accepted', 'picked_up', 'in_transit'])
        ).count()

        week_ago = utcnow() - timedelta(days=7)
        recent_orders = _ConsumerOrder.query.filter(_ConsumerOrder.created_at >= week_ago).count()

        return jsonify({
            'totalFarmers': total_farmers,
            'totalDistributors': total_distributors,
            'totalConsumers': total_consumers,
            'activeDeliveryPartners': active_delivery_partners,
            'totalOrders': total_orders,
            'totalRevenue': total_revenue,
            'grossRevenue': gross_revenue,
            'activeDeliveries': active_deliveries,
            'recentOrders': recent_orders,
        }), 200
    except Exception as e:
        traceback.print_exc()
        return jsonify({'message': f'Failed to fetch stats: {str(e)}'}), 500


# ==================== USER MANAGEMENT ====================

@admin_bp.route('/users', methods=['GET'])
@admin_required
def list_users():
    """List users with optional role filter and search."""
    role = request.args.get('role')
    search = request.args.get('search', '').strip()
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 25))

    query = _User.query
    if role:
        query = query.filter_by(role=role)
    if search:
        query = query.filter(
            (_User.name.ilike(f'%{search}%')) |
            (_User.email.ilike(f'%{search}%')) |
            (_User.phone.ilike(f'%{search}%'))
        )
    query = query.order_by(_User.created_at.desc())
    total = query.count()
    users = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'users': [u.to_dict() for u in users],
        'total': total,
        'page': page,
        'perPage': per_page,
    }), 200


@admin_bp.route('/users/<user_id>', methods=['GET'])
@admin_required
def get_user_detail(user_id):
    """Get detailed info about a specific user."""
    user = _User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404
    return jsonify(user.to_dict()), 200


@admin_bp.route('/users/<user_id>/suspend', methods=['POST'])
@admin_required
def suspend_user(user_id):
    """Suspend or unsuspend a user."""
    user = _User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404
    if user.role == 'admin':
        return jsonify({'message': 'Cannot suspend an admin'}), 400

    data = request.get_json() or {}
    suspend = data.get('suspend', True)
    user.is_suspended = suspend
    _db.session.commit()

    action = 'suspend_user' if suspend else 'unsuspend_user'
    log_admin_action(request.admin_user.id, action, 'user', user_id, {'email': user.email, 'role': user.role})

    return jsonify({'message': f"User {'suspended' if suspend else 'activated'} successfully", 'user': user.to_dict()}), 200


@admin_bp.route('/users/<user_id>/verify-payout', methods=['POST'])
@admin_required
def verify_payout(user_id):
    """Verify or unverify a seller's payout account."""
    user = _User.query.get(user_id)
    if not user:
        return jsonify({'message': 'User not found'}), 404

    data = request.get_json() or {}
    verified = data.get('verified', True)
    user.payout_verified = verified
    _db.session.commit()

    log_admin_action(request.admin_user.id, 'verify_payout' if verified else 'unverify_payout', 'user', user_id, {
        'email': user.email,
        'bankAccount': user.bank_account_number[-4:] if user.bank_account_number else None,
        'upiId': user.upi_id,
    })

    return jsonify({'message': f"Payout account {'verified' if verified else 'unverified'}", 'user': user.to_dict()}), 200


# ==================== ORDER MONITORING ====================

@admin_bp.route('/orders', methods=['GET'])
@admin_required
def list_orders():
    """List all consumer orders with buyer/seller info."""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 25))
    status = request.args.get('status')
    payment_status = request.args.get('payment_status')

    query = _ConsumerOrder.query
    if status:
        query = query.filter_by(status=status)
    if payment_status:
        query = query.filter_by(payment_status=payment_status)
    query = query.order_by(_ConsumerOrder.created_at.desc())

    total = query.count()
    orders = query.offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for o in orders:
        d = o.to_dict()
        buyer = _User.query.get(o.consumer_id)
        seller = _User.query.get(o.distributor_id)
        inv = _DistributorInventory.query.get(o.inventory_id) if o.inventory_id else None
        d['buyerName'] = buyer.name if buyer else 'Unknown'
        d['buyerEmail'] = buyer.email if buyer else None
        d['sellerName'] = seller.name if seller else 'Unknown'
        d['sellerEmail'] = seller.email if seller else None
        d['productName'] = inv.product_name if inv else 'N/A'
        result.append(d)

    return jsonify({'orders': result, 'total': total, 'page': page, 'perPage': per_page}), 200


# ==================== DELIVERY MONITORING ====================

@admin_bp.route('/deliveries', methods=['GET'])
@admin_required
def list_deliveries():
    """List all delivery tasks with delay info."""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 25))
    status = request.args.get('status')

    query = _DeliveryTask.query
    if status:
        query = query.filter_by(status=status)
    query = query.order_by(_DeliveryTask.created_at.desc())

    total = query.count()
    tasks = query.offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for t in tasks:
        d = t.to_dict()
        if t.status in ('available', 'accepted') and t.created_at:
            created = t.created_at.replace(tzinfo=timezone.utc) if t.created_at.tzinfo is None else t.created_at
            elapsed = utcnow() - created
            d['delayMinutes'] = int(elapsed.total_seconds() / 60)
        else:
            d['delayMinutes'] = 0
        partner = _User.query.get(t.delivery_partner_id) if t.delivery_partner_id else None
        d['partnerName'] = partner.name if partner else 'Unassigned'
        result.append(d)

    return jsonify({'deliveries': result, 'total': total, 'page': page, 'perPage': per_page}), 200


# ==================== ERROR & SYSTEM LOGS ====================

@admin_bp.route('/logs/errors', methods=['GET'])
@admin_required
def list_error_logs():
    """List system error logs."""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 50))
    error_type = request.args.get('type')

    query = _SystemErrorLog.query
    if error_type:
        query = query.filter_by(error_type=error_type)
    query = query.order_by(_SystemErrorLog.created_at.desc())

    total = query.count()
    logs = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({'logs': [l.to_dict() for l in logs], 'total': total, 'page': page, 'perPage': per_page}), 200


@admin_bp.route('/logs/actions', methods=['GET'])
@admin_required
def list_admin_actions():
    """List admin action audit log."""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 50))

    query = _AdminActionLog.query.order_by(_AdminActionLog.created_at.desc())
    total = query.count()
    entries = query.offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for e in entries:
        d = e.to_dict()
        admin = _User.query.get(e.admin_id)
        d['adminName'] = admin.name if admin else 'Unknown'
        result.append(d)

    return jsonify({'logs': result, 'total': total, 'page': page, 'perPage': per_page}), 200


# ==================== SUPPORT TICKETS (Admin side) ====================

@admin_bp.route('/tickets', methods=['GET'])
@admin_required
def list_tickets():
    """List all support tickets."""
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 25))
    status = request.args.get('status')

    query = _SupportTicket.query
    if status:
        query = query.filter_by(status=status)
    query = query.order_by(_SupportTicket.created_at.desc())

    total = query.count()
    tickets = query.offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for t in tickets:
        d = t.to_dict()
        user = _User.query.get(t.user_id)
        d['userName'] = user.name if user else 'Unknown'
        d['userEmail'] = user.email if user else None
        d['userRole'] = user.role if user else None
        d['replyCount'] = len(t.replies) if t.replies else 0
        result.append(d)

    return jsonify({'tickets': result, 'total': total, 'page': page, 'perPage': per_page}), 200


@admin_bp.route('/tickets/<int:ticket_id>', methods=['GET'])
@admin_required
def get_ticket_detail(ticket_id):
    """Get ticket detail with replies."""
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket:
        return jsonify({'message': 'Ticket not found'}), 404

    d = ticket.to_dict()
    user = _User.query.get(ticket.user_id)
    d['userName'] = user.name if user else 'Unknown'
    d['userEmail'] = user.email if user else None
    d['userRole'] = user.role if user else None
    d['replies'] = []
    for r in sorted(ticket.replies, key=lambda x: x.created_at):
        rd = r.to_dict()
        reply_user = _User.query.get(r.user_id)
        rd['userName'] = reply_user.name if reply_user else 'Unknown'
        d['replies'].append(rd)

    return jsonify(d), 200


@admin_bp.route('/tickets/<int:ticket_id>/reply', methods=['POST'])
@admin_required
def reply_to_ticket(ticket_id):
    """Admin replies to a support ticket."""
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket:
        return jsonify({'message': 'Ticket not found'}), 404

    data = request.get_json() or {}
    message = data.get('message', '').strip()
    if not message:
        return jsonify({'message': 'Message is required'}), 400

    reply = _TicketReply(
        ticket_id=ticket_id,
        user_id=request.admin_user.id,
        message=message,
        is_admin=True,
    )
    _db.session.add(reply)

    new_status = data.get('status')
    if new_status and new_status in ('open', 'in_progress', 'resolved', 'closed'):
        ticket.status = new_status
        if new_status in ('resolved', 'closed'):
            ticket.resolved_at = utcnow()

    _db.session.commit()

    log_admin_action(request.admin_user.id, 'reply_ticket', 'ticket', ticket_id, {'status': ticket.status})

    return jsonify({'message': 'Reply sent', 'reply': reply.to_dict()}), 201


@admin_bp.route('/tickets/<int:ticket_id>/status', methods=['PUT'])
@admin_required
def update_ticket_status(ticket_id):
    """Update ticket status."""
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket:
        return jsonify({'message': 'Ticket not found'}), 404

    data = request.get_json() or {}
    new_status = data.get('status')
    if not new_status or new_status not in ('open', 'in_progress', 'resolved', 'closed'):
        return jsonify({'message': 'Invalid status'}), 400

    ticket.status = new_status
    if new_status in ('resolved', 'closed'):
        ticket.resolved_at = utcnow()
    _db.session.commit()

    log_admin_action(request.admin_user.id, 'update_ticket_status', 'ticket', ticket_id, {'newStatus': new_status})

    return jsonify({'message': 'Status updated', 'ticket': ticket.to_dict()}), 200

# ==================== SUPPORT TICKETS (User facing) ====================
# NOTE: User-facing support endpoints are now in support_api.py
# Endpoints moved to /api/support/tickets (see support_api.py)
#   GET    /api/support/tickets           → list_my_tickets()
#   POST   /api/support/tickets           → create_ticket()
#   GET    /api/support/tickets/:id       → get_ticket()
#   POST   /api/support/tickets/:id/reply  → reply_to_ticket()
#   POST   /api/support/tickets/:id/close → close_ticket()
#   GET    /api/support/categories        → get_categories()
#   GET    /api/support/stats             → get_my_stats()
