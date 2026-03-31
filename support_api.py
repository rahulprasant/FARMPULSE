"""
User Support API Blueprint
Provides dedicated support ticket endpoints for regular users.
Separate from admin ticket management (/api/admin/tickets).
"""
import json
import os
import traceback
from datetime import datetime, timezone
from functools import wraps
from flask import Blueprint, request, jsonify

support_bp = Blueprint('support', __name__, url_prefix='/api/support')

# Injected references — set by init_support_api()
_db = None
_SupportTicket = None
_TicketReply = None
_User = None
_get_current_user = None


def init_support_api(db, SupportTicket, TicketReply, User, get_current_user_from_request):
    """Call from app.py after all models are defined to inject references."""
    global _db, _SupportTicket, _TicketReply, _User, _get_current_user
    _db = db
    _SupportTicket = SupportTicket
    _TicketReply = TicketReply
    _User = User
    _get_current_user = get_current_user_from_request


def utcnow():
    return datetime.now(timezone.utc)


def _build_manager_contact(role_name, env_prefix, fallback_user=None):
    name = os.environ.get(f'{env_prefix}_NAME')
    phone = os.environ.get(f'{env_prefix}_PHONE')
    email = os.environ.get(f'{env_prefix}_EMAIL')

    if fallback_user is not None:
        if not name:
            name = fallback_user.name
        if not phone:
            phone = fallback_user.phone
        if not email:
            email = fallback_user.email

    return {
        'role': role_name,
        'name': name or 'Not assigned',
        'phone': phone or None,
        'email': email or None,
    }


def auth_required(f):
    """Decorator that requires user authentication."""
    @wraps(f)
    def decorated(*args, **kwargs):
        user = _get_current_user()
        if not user:
            return jsonify({'message': 'Authentication required', 'code': 'AUTH_REQUIRED'}), 401
        request.current_user = user
        return f(*args, **kwargs)
    return decorated


# ==================== SUPPORT TICKETS (User API) ====================

@support_bp.route('/tickets', methods=['GET'])
@auth_required
def list_my_tickets():
    """List all support tickets for the current user."""
    user = request.current_user
    
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    status = request.args.get('status')
    
    query = _SupportTicket.query.filter_by(user_id=user.id)
    if status:
        query = query.filter_by(status=status)
    
    query = query.order_by(_SupportTicket.created_at.desc())
    total = query.count()
    tickets = query.offset((page - 1) * per_page).limit(per_page).all()
    
    result = []
    for t in tickets:
        d = t.to_dict()
        d['replyCount'] = len(t.replies) if t.replies else 0
        result.append(d)
    
    return jsonify({
        'tickets': result,
        'total': total,
        'page': page,
        'perPage': per_page,
    }), 200


@support_bp.route('/tickets', methods=['POST'])
@auth_required
def create_ticket():
    """Create a new support ticket."""
    user = request.current_user
    
    data = request.get_json() or {}
    subject = data.get('subject', '').strip()
    description = data.get('description', '').strip()
    category = data.get('category', 'general')
    priority = data.get('priority', 'medium')
    
    if not subject or not description:
        return jsonify({'message': 'Subject and description are required'}), 400
    
    if category not in ('general', 'order', 'payment', 'delivery', 'account'):
        category = 'general'
    
    if priority not in ('low', 'medium', 'high', 'urgent'):
        priority = 'medium'
    
    ticket = _SupportTicket(
        user_id=user.id,
        subject=subject,
        description=description,
        category=category,
        priority=priority,
        status='open',
    )
    _db.session.add(ticket)
    _db.session.commit()
    
    return jsonify({
        'message': 'Support ticket created successfully',
        'ticket': ticket.to_dict(),
    }), 201


@support_bp.route('/tickets/<int:ticket_id>', methods=['GET'])
@auth_required
def get_ticket(ticket_id):
    """Get a specific support ticket with all replies."""
    user = request.current_user
    
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket or ticket.user_id != user.id:
        return jsonify({'message': 'Ticket not found'}), 404
    
    d = ticket.to_dict()
    d['replies'] = []
    
    for r in sorted(ticket.replies, key=lambda x: x.created_at):
        rd = r.to_dict()
        reply_user = _User.query.get(r.user_id)
        rd['userName'] = reply_user.name if reply_user else ('Admin' if r.is_admin else 'You')
        rd['userRole'] = reply_user.role if reply_user else 'admin'
        rd['isCurrentUser'] = (r.user_id == user.id)
        d['replies'].append(rd)
    
    return jsonify(d), 200


@support_bp.route('/tickets/<int:ticket_id>/reply', methods=['POST'])
@auth_required
def reply_to_ticket(ticket_id):
    """User replies to their own support ticket."""
    user = request.current_user
    
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket or ticket.user_id != user.id:
        return jsonify({'message': 'Ticket not found'}), 404
    
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    
    if not message:
        return jsonify({'message': 'Message is required'}), 400
    
    if len(message) > 5000:
        return jsonify({'message': 'Message is too long (max 5000 characters)'}), 400
    
    reply = _TicketReply(
        ticket_id=ticket_id,
        user_id=user.id,
        message=message,
        is_admin=False,
    )
    _db.session.add(reply)
    
    # Re-open ticket if it was resolved/closed and user replies
    if ticket.status in ('resolved', 'closed'):
        ticket.status = 'open'
        ticket.updated_at = utcnow()
    
    _db.session.commit()
    
    return jsonify({
        'message': 'Reply sent successfully',
        'reply': reply.to_dict(),
    }), 201


@support_bp.route('/tickets/<int:ticket_id>/close', methods=['POST'])
@auth_required
def close_ticket(ticket_id):
    """User closes their own support ticket."""
    user = request.current_user
    
    ticket = _SupportTicket.query.get(ticket_id)
    if not ticket or ticket.user_id != user.id:
        return jsonify({'message': 'Ticket not found'}), 404
    
    if ticket.status == 'closed':
        return jsonify({'message': 'Ticket is already closed'}), 400
    
    ticket.status = 'closed'
    ticket.resolved_at = utcnow()
    ticket.updated_at = utcnow()
    _db.session.commit()
    
    return jsonify({
        'message': 'Ticket closed successfully',
        'ticket': ticket.to_dict(),
    }), 200


@support_bp.route('/categories', methods=['GET'])
def get_categories():
    """Get available support ticket categories and priorities."""
    # Manager contact details can be configured with environment variables:
    # SUPPORT_ORDER_MANAGER_NAME/PHONE/EMAIL and SUPPORT_DELIVERY_MANAGER_NAME/PHONE/EMAIL.
    # If not configured, fallback to first available admin and delivery partner users.
    order_manager_user = _User.query.filter_by(role='admin').first()
    delivery_manager_user = _User.query.filter_by(role='delivery_partner').first()

    return jsonify({
        'categories': [
            {'value': 'general', 'label': 'General Inquiry'},
            {'value': 'order', 'label': 'Order Issues'},
            {'value': 'payment', 'label': 'Payment Issues'},
            {'value': 'delivery', 'label': 'Delivery Issues'},
            {'value': 'account', 'label': 'Account Issues'},
        ],
        'priorities': [
            {'value': 'low', 'label': 'Low'},
            {'value': 'medium', 'label': 'Medium'},
            {'value': 'high', 'label': 'High'},
            {'value': 'urgent', 'label': 'Urgent'},
        ],
        'statuses': [
            {'value': 'open', 'label': 'Open', 'color': 'blue'},
            {'value': 'in_progress', 'label': 'In Progress', 'color': 'yellow'},
            {'value': 'resolved', 'label': 'Resolved', 'color': 'green'},
            {'value': 'closed', 'label': 'Closed', 'color': 'gray'},
        ],
        'managerContacts': {
            'orderManager': _build_manager_contact(
                role_name='Order Manager',
                env_prefix='SUPPORT_ORDER_MANAGER',
                fallback_user=order_manager_user,
            ),
            'deliveryManager': _build_manager_contact(
                role_name='Delivery Manager',
                env_prefix='SUPPORT_DELIVERY_MANAGER',
                fallback_user=delivery_manager_user,
            ),
        },
    }), 200


@support_bp.route('/stats', methods=['GET'])
@auth_required
def get_my_stats():
    """Get support ticket statistics for current user."""
    user = request.current_user
    
    total_tickets = _SupportTicket.query.filter_by(user_id=user.id).count()
    open_tickets = _SupportTicket.query.filter_by(user_id=user.id, status='open').count()
    in_progress = _SupportTicket.query.filter_by(user_id=user.id, status='in_progress').count()
    resolved = _SupportTicket.query.filter_by(user_id=user.id, status='resolved').count()
    closed = _SupportTicket.query.filter_by(user_id=user.id, status='closed').count()
    
    return jsonify({
        'total': total_tickets,
        'open': open_tickets,
        'inProgress': in_progress,
        'resolved': resolved,
        'closed': closed,
    }), 200
